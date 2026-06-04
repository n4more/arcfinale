// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract ArcFinale {
    struct Legacy {
        address creator;
        string title;
        string message;
        address[] beneficiaries;
        uint256[] shares; // in basis points (total = 10000)
        uint256 totalDeposited;
        bool released;
        uint256 releaseAt;
        uint256 createdAt;
    }

    struct Tribute {
        address from;
        uint256 legacyId;
        string message;
        uint256 amount;
        uint256 timestamp;
    }

    Legacy[] public legacies;
    Tribute[] public tributes;
    mapping(address => uint256[]) private myLegacies;
    mapping(address => uint256[]) private myTributes;

    function create(
        string calldata title,
        string calldata message,
        address[] calldata beneficiaries,
        uint256[] calldata shares,
        uint256 releaseAt
    ) external payable returns (uint256) {
        require(beneficiaries.length > 0, "Need beneficiaries");
        require(beneficiaries.length == shares.length, "Length mismatch");
        require(releaseAt > block.timestamp, "Must be future");
        uint256 total = 0;
        for (uint256 i = 0; i < shares.length; i++) total += shares[i];
        require(total == 10000, "Shares must total 10000");
        uint256 id = legacies.length;
        legacies.push(Legacy(msg.sender, title, message, beneficiaries, shares, msg.value, false, releaseAt, block.timestamp));
        myLegacies[msg.sender].push(id);
        return id;
    }

    function contribute(uint256 legacyId, string calldata message) external payable {
        Legacy storage l = legacies[legacyId];
        require(!l.released, "Already released");
        require(msg.value > 0, "Amount required");
        l.totalDeposited += msg.value;
        uint256 id = tributes.length;
        tributes.push(Tribute(msg.sender, legacyId, message, msg.value, block.timestamp));
        myTributes[msg.sender].push(id);
    }

    function release(uint256 legacyId) external {
        Legacy storage l = legacies[legacyId];
        require(block.timestamp >= l.releaseAt, "Not time yet");
        require(!l.released, "Already released");
        l.released = true;
        for (uint256 i = 0; i < l.beneficiaries.length; i++) {
            uint256 payout = (l.totalDeposited * l.shares[i]) / 10000;
            if (payout > 0) payable(l.beneficiaries[i]).transfer(payout);
        }
    }

    function getLegacy(uint256 id) external view returns (Legacy memory) { return legacies[id]; }
    function getTribute(uint256 id) external view returns (Tribute memory) { return tributes[id]; }
    function getMyLegacies() external view returns (uint256[] memory) { return myLegacies[msg.sender]; }
    function getMyTributes() external view returns (uint256[] memory) { return myTributes[msg.sender]; }
    function totalLegacies() external view returns (uint256) { return legacies.length; }
}
