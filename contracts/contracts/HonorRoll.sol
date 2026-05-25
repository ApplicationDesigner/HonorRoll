// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract HonorRoll {
    struct Nomination {
        address nominator;
        address nominee;
        string reason;
        string category;
        uint256 votes;
        uint256 timestamp;
    }

    Nomination[] public nominations;
    mapping(uint256 => mapping(address => bool)) public hasVoted;
    mapping(address => uint256[]) private myNominations;
    mapping(address => uint256) public totalVotesReceived;

    function nominate(address nominee, string calldata reason, string calldata category) external returns (uint256) {
        require(nominee != msg.sender, "Self nominate");
        uint256 id = nominations.length;
        nominations.push(Nomination(msg.sender, nominee, reason, category, 0, block.timestamp));
        myNominations[nominee].push(id);
        return id;
    }

    function vote(uint256 id) external {
        require(!hasVoted[id][msg.sender], "Already voted");
        hasVoted[id][msg.sender] = true;
        nominations[id].votes++;
        totalVotesReceived[nominations[id].nominee]++;
    }

    function getNomination(uint256 id) external view returns (Nomination memory) { return nominations[id]; }
    function getMyNominations() external view returns (uint256[] memory) { return myNominations[msg.sender]; }
    function getRecent(uint256 count) external view returns (Nomination[] memory) {
        uint256 total = nominations.length;
        uint256 n = count > total ? total : count;
        Nomination[] memory result = new Nomination[](n);
        for (uint256 i = 0; i < n; i++) result[i] = nominations[total - 1 - i];
        return result;
    }
    function totalNominations() external view returns (uint256) { return nominations.length; }
}
