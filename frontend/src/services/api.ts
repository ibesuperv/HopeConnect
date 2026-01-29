import type { AuthResponse, User, Organization, Project, ProjectStats, Donation, Disbursement } from '../types';

export const API_URL = 'http://localhost:3001'; // Base URL for your backend

type RequestMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

async function request<T>(
  endpoint: string,
  method: RequestMethod = 'GET',
  body?: any,
  token?: string
): Promise<T> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const contentType = response.headers.get("content-type");

  if (contentType && contentType.includes("application/json")) {
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Something went wrong');
    }
    return data as T;
  }

  const text = await response.text();
  if (!response.ok) {
    console.error(`API Error (${response.status}):`, text);
    throw new Error(`Server Error (${response.status}). Please check console/network logs.`);
  }

  return text as unknown as T;
}

// Helper for FormData (Multipart)
async function requestFormData<T>(
  endpoint: string,
  method: RequestMethod = 'POST',
  formData: FormData,
  token?: string
): Promise<T> {
  const headers: HeadersInit = {};

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  // Content-Type is set automatically by the browser for FormData

  const response = await fetch(`${API_URL}${endpoint}`, {
    method,
    headers,
    body: formData,
  });

  const contentType = response.headers.get("content-type");

  if (contentType && contentType.includes("application/json")) {
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Something went wrong');
    }
    return data as T;
  }

  const text = await response.text();
  if (!response.ok) {
    throw new Error(`Server Error (${response.status})`);
  }

  return text as unknown as T;
}

export const authService = {
  login: async (email: string, password: string): Promise<AuthResponse> => {
    return request<AuthResponse>('/api/v1/auth/login', 'POST', { email, password });
  },

  register: async (data: any): Promise<AuthResponse> => {
    return request<AuthResponse>('/api/v1/auth/register', 'POST', data);
  },

  updateProfile: async (data: any, token: string): Promise<User> => {
    return request<User>('/api/v1/auth/me', 'PUT', data, token);
  },

  changePassword: async (data: any, token: string): Promise<{ message: string }> => {
    return request<{ message: string }>('/api/v1/auth/change-password', 'PUT', data, token);
  },

  isTokenExpired: (token: string): boolean => {
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        window.atob(base64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      const { exp } = JSON.parse(jsonPayload);
      if (!exp) return false;
      return Date.now() >= exp * 1000;
    } catch (error) {
      return true;
    }
  }
};

export const orgService = {
  getMyOrganizations: async (token: string): Promise<Organization[]> => {
    return request<Organization[]>('/api/v1/orgs/my', 'GET', undefined, token);
  },

  getAllOrganizations: async (token: string): Promise<Organization[]> => {
    return request<Organization[]>('/api/v1/orgs', 'GET', undefined, token);
  },

  createOrganization: async (data: Partial<Organization>, token: string): Promise<Organization> => {
    return request<Organization>('/api/v1/orgs', 'POST', data, token);
  },

  getOrganization: async (id: number, token: string): Promise<Organization> => {
    return request<Organization>(`/api/v1/orgs/${id}`, 'GET', undefined, token);
  },

  updateOrganization: async (id: number, data: Partial<Organization>, token: string): Promise<Organization> => {
    return request<Organization>(`/api/v1/orgs/${id}`, 'PUT', data, token);
  },

  deleteOrganization: async (id: number, token: string): Promise<{ message: string }> => {
    return request<{ message: string }>(`/api/v1/orgs/${id}`, 'DELETE', undefined, token);
  },

  getOrganizationSummary: async (id: number, token: string): Promise<any> => {
    return request<any>(`/api/v1/orgs/${id}/summary`, 'GET', undefined, token);
  },

  getOrganizationStats: async (id: number, token: string): Promise<any> => {
    return request<any>(`/api/v1/orgs/${id}/stats`, 'GET', undefined, token);
  },

  getOfficerDetails: async (officerId: number, token: string): Promise<{
    officer: any;
    stats: {
      totalOrganizations: number;
      totalProjects: number;
      totalDonations: number;
      totalDisbursed: number;
      remainingFunds: number;
    };
    organizations: Organization[];
    projects: Project[];
  }> => {
    return request<any>(`/api/v1/orgs/officer/${officerId}`, 'GET', undefined, token);
  }
};

export const projectService = {
  getAllProjects: async (token: string): Promise<Project[]> => {
    return request<Project[]>('/api/v1/projects', 'GET', undefined, token);
  },

  getActiveProjects: async (token: string): Promise<Project[]> => {
    return request<Project[]>('/api/v1/projects/active', 'GET', undefined, token);
  },

  getProjectsByOrg: async (orgId: number, token: string): Promise<Project[]> => {
    return request<Project[]>(`/api/v1/projects/org/${orgId}`, 'GET', undefined, token);
  },

  getMyProjects: async (token: string): Promise<Project[]> => {
    return request<Project[]>('/api/v1/projects/my', 'GET', undefined, token);
  },

  getProject: async (id: number, token: string): Promise<Project> => {
    return request<Project>(`/api/v1/projects/${id}`, 'GET', undefined, token);
  },

  createProject: async (data: Partial<Project>, token: string): Promise<Project> => {
    return request<Project>('/api/v1/projects', 'POST', data, token);
  },

  updateProject: async (id: number, data: Partial<Project>, token: string): Promise<Project> => {
    return request<Project>(`/api/v1/projects/${id}`, 'PUT', data, token);
  },

  deleteProject: async (id: number, token: string): Promise<{ message: string }> => {
    return request<{ message: string }>(`/api/v1/projects/${id}`, 'DELETE', undefined, token);
  },

  getProjectStats: async (id: number, token: string): Promise<ProjectStats> => {
    return request<ProjectStats>(`/api/v1/projects/${id}/stats`, 'GET', undefined, token);
  },

  updateStatus: async (id: number, status: string, token: string): Promise<Project> => {
    return request<Project>(`/api/v1/projects/${id}`, 'PUT', { status }, token);
  }
};

export const donationService = {
  // Updated signature to accept paymentRef
  donate: async (projectId: number, amount: number, isAnonymous: boolean, paymentRef: string, token?: string): Promise<Donation> => {
    if (isAnonymous) {
      const res = await request<any>('/api/v1/donations/anonymous', 'POST', {
        project_id: projectId,
        amount,
        payment_ref: paymentRef
      });

      return {
        id: res.reference_id,
        tracking_id: res.reference_id,
        amount: amount,
        is_anonymous: true,
        status: 'pending',
        created_at: new Date().toISOString(),
        project_id: projectId,
        payment_ref: paymentRef
      } as Donation;
    }

    if (!token) throw new Error("Authentication required for non-anonymous donation");

    return request<Donation>('/api/v1/donations', 'POST', {
      project_id: projectId,
      amount,
      payment_ref: paymentRef
    }, token);
  },

  getProjectDonations: async (projectId: number, token: string): Promise<Donation[]> => {
    try {
      return await request<Donation[]>(`/api/v1/donations/project/${projectId}`, 'GET', undefined, token);
    } catch (e) {
      console.warn("Could not fetch full donation list", e);
      return [];
    }
  },

  getPublicProjectDonors: async (projectId: number, token?: string): Promise<any[]> => {
    return request<any[]>(`/api/v1/donations/project/${projectId}/donors`, 'GET', undefined, token);
  },

  getRecentDonations: async (token: string): Promise<any[]> => {
    return request<any[]>('/api/v1/donations/recent', 'GET', undefined, token);
  },

  getTopDonors: async (token: string): Promise<any[]> => {
    return request<any[]>('/api/v1/donations/top-donors', 'GET', undefined, token);
  },

  verifyDonation: async (donationId: number, token: string): Promise<Donation> => {
    return request<Donation>(`/api/v1/donations/${donationId}/verify`, 'PUT', undefined, token);
  },

  trackDonation: async (trackingId: string, token?: string): Promise<Donation> => {
    const res = await request<any>(`/api/v1/donations/anonymous/${trackingId}/status`, 'GET', undefined, token);

    return {
      id: res.donation_id,
      status: res.status === 'CREATED' ? 'pending' : (res.status === 'APPROVED' ? 'verified' : res.status.toLowerCase()),
      amount: '---',
      is_anonymous: true,
      created_at: new Date().toISOString(),
      project_id: 0,
      project: { title: 'Tracked Project', status: 'active' }
    } as Donation;
  },

  getMyDonations: async (token: string): Promise<Donation[]> => {
    return request<Donation[]>('/api/v1/donations/my', 'GET', undefined, token);
  }
};

export const disbursementService = {
  create: async (data: FormData, token: string): Promise<{ disbursement: Disbursement }> => {
    return requestFormData<{ disbursement: Disbursement }>('/api/v1/disbursements', 'POST', data, token);
  },
  getByProject: async (projectId: number, token: string): Promise<Disbursement[]> => {
    return request<Disbursement[]>(`/api/v1/disbursements/project/${projectId}`, 'GET', undefined, token);
  },
  verify: async (id: number, token: string): Promise<any> => {
    return request<any>(`/api/v1/disbursements/${id}/verify`, 'GET', undefined, token);
  }
};