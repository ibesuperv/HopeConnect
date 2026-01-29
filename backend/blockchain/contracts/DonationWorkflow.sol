// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract DonationWorkflow {

    enum Status {
        Created,
        Approved,
        Disbursed
    }

    struct Donation {
        uint256 id;
        uint256 amount;
        Status status;
        bool exists;
    }

    struct ReceiptAnchor {
        bytes32 hashRoot;
        uint256 timestamp;
        bool exists;
    }

    mapping(uint256 => Donation) private donations;
    mapping(uint256 => ReceiptAnchor) private receiptAnchors;

    address public admin;

    event DonationCreated(uint256 donationId, uint256 amount);
    event DonationApproved(uint256 donationId);
    event DonationDisbursed(uint256 donationId);
    event ReceiptHashAnchored(uint256 disbursementId, bytes32 hashRoot);

    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin");
        _;
    }

    constructor() {
        admin = msg.sender;
    }

    function createDonation(uint256 donationId, uint256 amount) external {
        require(!donations[donationId].exists, "Donation exists");

        donations[donationId] = Donation({
            id: donationId,
            amount: amount,
            status: Status.Created,
            exists: true
        });

        emit DonationCreated(donationId, amount);
    }

    function approveDonation(uint256 donationId) external onlyAdmin {
        require(donations[donationId].exists, "Donation missing");
        require(donations[donationId].status == Status.Created, "Invalid state");

        donations[donationId].status = Status.Approved;
        emit DonationApproved(donationId);
    }

    function disburseDonation(uint256 donationId) external onlyAdmin {
        require(donations[donationId].exists, "Donation missing");
        require(donations[donationId].status == Status.Approved, "Not approved");

        donations[donationId].status = Status.Disbursed;
        emit DonationDisbursed(donationId);
    }

    function anchorReceiptHash(
        uint256 disbursementId,
        bytes32 receiptHashRoot
    ) external onlyAdmin {
        require(!receiptAnchors[disbursementId].exists, "Already anchored");

        receiptAnchors[disbursementId] = ReceiptAnchor({
            hashRoot: receiptHashRoot,
            timestamp: block.timestamp,
            exists: true
        });

        emit ReceiptHashAnchored(disbursementId, receiptHashRoot);
    }

    function getStatus(uint256 donationId) external view returns (Status) {
        require(donations[donationId].exists, "Donation missing");
        return donations[donationId].status;
    }

    function getReceiptHash(uint256 disbursementId)
        external
        view
        returns (bytes32, uint256)
    {
        require(receiptAnchors[disbursementId].exists, "No receipt");
        ReceiptAnchor memory r = receiptAnchors[disbursementId];
        return (r.hashRoot, r.timestamp);
    }
}
