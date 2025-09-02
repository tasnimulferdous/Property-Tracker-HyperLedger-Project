// /*
//  * Copyright IBM Corp. All Rights Reserved.
//  *
//  * SPDX-License-Identifier: Apache-2.0
//  */

// 'use strict';

// const { Gateway, Wallets } = require('fabric-network');
// const path = require('path');
// const fs = require('fs');


// async function main( params ) {
//     try {
//         // load the network configuration
//         const ccpPath = path.resolve(__dirname, '..', '..', 'test-network', 'organizations', 'peerOrganizations', 'org1.example.com', 'connection-org1.json');
//         let ccp = JSON.parse(fs.readFileSync(ccpPath, 'utf8'));

//         // Create a new file system based wallet for managing identities.
//         const walletPath = path.join(process.cwd(), 'wallet');
//         const wallet = await Wallets.newFileSystemWallet(walletPath);
//         console.log(`Wallet path: ${walletPath}`);

//         // Check to see if we've already enrolled the user.
//         const identity = await wallet.get('appUser');
//         if (!identity) {
//             console.log('An identity for the user "appUser" does not exist in the wallet');
//             console.log('Run the registerUser.js application before retrying');
//             return;
//         }

//         // Create a new gateway for connecting to our peer node.
//         const gateway = new Gateway();
//         await gateway.connect(ccp, { wallet, identity: 'appUser', discovery: { enabled: true, asLocalhost: true } });

//         // Get the network (channel) our contract is deployed to.
//         const network = await gateway.getNetwork('mychannel');

//         // Get the contract from the network.
//         const contract = network.getContract('fabcar');

//         // gathering payload data
//         const key = params.key
//         const make = params.make
//         const model = params.model 
//         const color = params.color 
//         const owner = params.owner 

//         // Submit the specified transaction.
//         // createCar transaction - requires 5 argument, ex: ('createCar', 'CAR12', 'Honda', 'Accord', 'Black', 'Tom')
//         await contract.submitTransaction('createCar', `${ key }`, `${ make }`, `${ model }`, `${ color }`, `${ owner }`);
//         console.log('Transaction has been submitted');

//         // Disconnect from the gateway.
//         await gateway.disconnect();

//     } 
//     catch (error) {
//         console.error(`Failed to create transaction: ${error}`);
//         process.exit(1);
//     }
// }

// // main();
// module.exports = { main }




/*
 * Copyright IBM Corp. All Rights Reserved.
 *
 * SPDX-License-Identifier: Apache-2.0
 */

'use strict';

const { Gateway, Wallets } = require('fabric-network');
const path = require('path');
const fs = require('fs');

/**
 * Add a new property to the ledger.
 * Required fields on params:
 *   - id (unique)
 *   - address
 *   - city
 *   - property_size
 *   - owner_name
 *   - property_type
 *
 * NOTE:
 * - Wallet/Admin/User configuration and network config are reused exactly as-is.
 * - Only the chaincode name and transaction/args differ from FabCar.
 */
async function main(params) {
  try {
    // 1) Load the existing network configuration (UNCHANGED)
    const ccpPath = path.resolve(
      __dirname,
      '..', '..',
      'test-network',
      'organizations',
      'peerOrganizations',
      'org1.example.com',
      'connection-org1.json'
    );
    const ccp = JSON.parse(fs.readFileSync(ccpPath, 'utf8'));

    // 2) Reuse the same file-system wallet (UNCHANGED)
    const walletPath = path.join(process.cwd(), 'wallet');
    const wallet = await Wallets.newFileSystemWallet(walletPath);
    console.log(`Wallet path: ${walletPath}`);

    // 3) Ensure the same app identity exists (UNCHANGED)
    const identity = await wallet.get('appUser');
    if (!identity) {
      console.log('An identity for the user "appUser" does not exist in the wallet');
      console.log('Run the registerUser.js application before retrying');
      return;
    }

    // 4) Connect gateway (UNCHANGED)
    const gateway = new Gateway();
    await gateway.connect(ccp, {
      wallet,
      identity: 'appUser',
      discovery: { enabled: true, asLocalhost: true }
    });

    // 5) Get channel + contract (contract name changed from "fabcar" -> "property")
    const network = await gateway.getNetwork('mychannel');
    const contract = network.getContract('property'); // <-- your new chaincode name

    // 6) Gather payload (NEW fields for Property)
    const id            = params.id;
    const address       = params.address;
    const city          = params.city;
    const property_size = params.property_size;   // keep as string
    const owner_name    = params.owner_name;
    const property_type = params.property_type;

    // Quick validation
    const missing = ['id','address','city','property_size','owner_name','property_type']
      .filter(k => !params[k] && params[k] !== 0);
    if (missing.length) {
      throw new Error(`Missing required field(s): ${missing.join(', ')}`);
    }

    // 7) Submit the CreateProperty transaction (NEW)
    // Chaincode function signature (example):
    //   CreateProperty(ctx, id, address, city, property_size, owner_name, property_type)
    await contract.submitTransaction(
      'CreateProperty',
      String(id),
      String(address),
      String(city),
      String(property_size),
      String(owner_name),
      String(property_type)
    );

    console.log('Property creation transaction has been submitted');

    // 8) Disconnect
    await gateway.disconnect();
  } catch (error) {
    console.error(`Failed to submit transaction: ${error}`);
    process.exit(1);
  }
}

// main();
module.exports = { main };
