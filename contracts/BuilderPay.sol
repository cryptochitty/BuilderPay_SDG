// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract BuilderPay {
    struct Builder {
        address wallet;
        string name;
        string project;
        uint256 totalReceived;
    }

    mapping(address => Builder) public builders;

    event BuilderRegistered(address indexed wallet, string name, string project);
    event DonationReceived(address indexed donor, address indexed builder, uint256 amount);

    function registerBuilder(string memory name, string memory project) public {
        require(bytes(name).length > 0, "Name required");
        builders[msg.sender] = Builder(msg.sender, name, project, 0);
        emit BuilderRegistered(msg.sender, name, project);
    }

    function donate(address builder) public payable {
        require(msg.value > 0, "No funds sent");
        require(builders[builder].wallet != address(0), "Builder not registered");

        builders[builder].totalReceived += msg.value;
        payable(builder).transfer(msg.value);

        emit DonationReceived(msg.sender, builder, msg.value);
    }

    function getBuilder(address wallet) public view returns (Builder memory) {
        return builders[wallet];
    }
}
