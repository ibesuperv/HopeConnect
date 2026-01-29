
export type Role = 'donor' | 'ngo_officer';

export interface User {
    id: number;
    username: string;
    email: string;
    mobile: string;
    role: Role;
    profileImage: string;
    created_at?: string;
}

export interface AuthResponse {
    token: string;
    user: User;
}

export interface ApiError {
    message: string;
}

export interface Organization {
    id: number;
    name: string;
    registration_no?: string;
    address?: string;
    contact_email: string;
    officer_id: number;
    officer?: {
        id: number;
        username: string;
        email: string;
        profile_image?: string;
        created_at?: string;
    };
    created_at?: string;
    updated_at?: string;
}

export type ProjectStatus = 'planned' | 'active' | 'completed';

export interface Project {
    id: number;
    title: string;
    description?: string;
    target_amount: string | number;
    collected_amount?: string | number;
    start_date?: string;
    end_date?: string;
    status: ProjectStatus;
    organization_id: number;
    organization?: Organization;
    created_at?: string;
    updated_at?: string;
}

export interface ProjectStats {
    project_id: number;
    target_amount: string;
    verified_on_chain: number;
    total_disbursed: number;
    remaining: number;
}

export interface Donation {
    id: number;
    amount: string | number;
    currency?: string;
    payment_ref?: string;
    donor_id?: number;
    donor?: {
        username: string;
        profile_image?: string;
    };
    project_id: number;
    organization_id?: number;
    organization?: Organization;
    project?: {
        id?: number;
        title: string;
        status?: ProjectStatus;
        organization_id?: number;
    };
    is_anonymous: boolean;
    status: 'pending' | 'verified' | 'failed';
    tracking_id?: string;
    transaction_hash?: string;
    created_at: string;
    finalStatus?: string; // from backend enrichment
}

export interface Receipt {
    _id?: string;
    disbursement_id: number;
    images: string[];
    image_hashes: string[];
    created_at?: string;
}

export interface Disbursement {
    id: number;
    project_id: number;
    amount: string | number;
    description: string;
    remaining_amount: string | number;
    organization_id: number;
    status: 'created' | 'onchain';
    receipt_hash_root?: string;
    onchain_tx?: string;
    created_at: string;
    receipt?: Receipt;
}
