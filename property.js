// /*
//  * Copyright IBM Corp. All Rights Reserved.
//  *
//  * SPDX-License-Identifier: Apache-2.0
//  */

// 'use strict';

// const { Contract } = require('fabric-contract-api');

// class FabCar extends Contract {

//     async initLedger(ctx) {
//         console.info('============= START : Initialize Ledger ===========');
//         const cars = [
//             {
//                 color: 'blue',
//                 make: 'Toyota',
//                 model: 'Prius',
//                 owner: 'Tomoko',
//             },
//             {
//                 color: 'red',
//                 make: 'Ford',
//                 model: 'Mustang',
//                 owner: 'Brad',
//             },
//             {
//                 color: 'green',
//                 make: 'Hyundai',
//                 model: 'Tucson',
//                 owner: 'Jin Soo',
//             },
//             {
//                 color: 'yellow',
//                 make: 'Volkswagen',
//                 model: 'Passat',
//                 owner: 'Max',
//             },
//             {
//                 color: 'black',
//                 make: 'Tesla',
//                 model: 'S',
//                 owner: 'Adriana',
//             },
//             {
//                 color: 'purple',
//                 make: 'Peugeot',
//                 model: '205',
//                 owner: 'Michel',
//             },
//             {
//                 color: 'white',
//                 make: 'Chery',
//                 model: 'S22L',
//                 owner: 'Aarav',
//             },
//             {
//                 color: 'violet',
//                 make: 'Fiat',
//                 model: 'Punto',
//                 owner: 'Pari',
//             },
//             {
//                 color: 'indigo',
//                 make: 'Tata',
//                 model: 'Nano',
//                 owner: 'Valeria',
//             },
//             {
//                 color: 'brown',
//                 make: 'Holden',
//                 model: 'Barina',
//                 owner: 'Shotaro',
//             },
//         ];

//         for (let i = 0; i < cars.length; i++) {
//             cars[i].docType = 'car';
//             await ctx.stub.putState('CAR' + i, Buffer.from(JSON.stringify(cars[i])));
//             console.info('Added <--> ', cars[i]);
//         }
//         console.info('============= END : Initialize Ledger ===========');
//     }

//     async queryCar(ctx, carNumber) {
//         const carAsBytes = await ctx.stub.getState(carNumber); // get the car from chaincode state
//         if (!carAsBytes || carAsBytes.length === 0) {
//             throw new Error(`${carNumber} does not exist`);
//         }
//         console.log(carAsBytes.toString());
//         return carAsBytes.toString();
//     }

//     async createCar(ctx, carNumber, make, model, color, owner) {
//         console.info('============= START : Create Car ===========');

//         const car = {
//             color,
//             docType: 'car',
//             make,
//             model,
//             owner,
//         };

//         await ctx.stub.putState(carNumber, Buffer.from(JSON.stringify(car)));
//         console.info('============= END : Create Car ===========');
//     }

//     async queryAllCars(ctx) {
//         const startKey = '';
//         const endKey = '';
//         const allResults = [];
//         for await (const {key, value} of ctx.stub.getStateByRange(startKey, endKey)) {
//             const strValue = Buffer.from(value).toString('utf8');
//             let record;
//             try {
//                 record = JSON.parse(strValue);
//             } catch (err) {
//                 console.log(err);
//                 record = strValue;
//             }
//             allResults.push({ Key: key, Record: record });
//         }
//         console.info(allResults);
//         return JSON.stringify(allResults);
//     }

//     async changeCarOwner(ctx, carNumber, newOwner) {
//         console.info('============= START : changeCarOwner ===========');

//         const carAsBytes = await ctx.stub.getState(carNumber); // get the car from chaincode state
//         if (!carAsBytes || carAsBytes.length === 0) {
//             throw new Error(`${carNumber} does not exist`);
//         }
//         const car = JSON.parse(carAsBytes.toString());
//         car.owner = newOwner;

//         await ctx.stub.putState(carNumber, Buffer.from(JSON.stringify(car)));
//         console.info('============= END : changeCarOwner ===========');
//     }

// }

// module.exports = FabCar;




/*
 * Copyright IBM Corp.
 *
 * SPDX-License-Identifier: Apache-2.0
 */

'use strict';

const { Contract } = require('fabric-contract-api');

class PropertyContract extends Contract {
  /**
   * Optional: initialize the ledger with sample properties
   */
  async InitLedger(ctx) {
    const sample = [
      { id: 'PROP1', address: '10 Main St', city: 'Austin', property_size: '1800', owner_name: 'Ava Li',   property_type: 'House' },
      { id: 'PROP2', address: '22 Oak Ave', city: 'Austin', property_size: '950',  owner_name: 'Sam Lee',  property_type: 'Condo' },
      { id: 'PROP3', address: '7 Pine Rd',  city: 'Dallas', property_size: '2100', owner_name: 'R. Patel', property_type: 'House' },
    ];

    for (const p of sample) {
      p.docType = 'property';
      await ctx.stub.putState(p.id, Buffer.from(JSON.stringify(p)));
      // composite index for city lookups (works without CouchDB)
      const indexKey = ctx.stub.createCompositeKey('city~id', [p.city, p.id]);
      await ctx.stub.putState(indexKey, Buffer.from('\u0000'));
    }
  }

  /**
   * Create a new property
   * @param {string} id - unique id
   * @param {string} address
   * @param {string} city
   * @param {string} property_size
   * @param {string} owner_name
   * @param {string} property_type
   * @returns JSON string of created property
   */
  async CreateProperty(ctx, id, address, city, property_size, owner_name, property_type) {
    const exists = await this.PropertyExists(ctx, id);
    if (exists) throw new Error(`Property ${id} already exists`);

    const property = {
      docType: 'property',
      id, address, city, property_size, owner_name, property_type,
    };

    await ctx.stub.putState(id, Buffer.from(JSON.stringify(property)));

    // maintain composite index for city
    const indexKey = ctx.stub.createCompositeKey('city~id', [city, id]);
    await ctx.stub.putState(indexKey, Buffer.from('\u0000'));

    return JSON.stringify(property);
  }

  /**
   * Read a property by unique ID
   */
  async ReadProperty(ctx, id) {
    const data = await ctx.stub.getState(id);
    if (!data || data.length === 0) throw new Error(`Property ${id} does not exist`);
    return data.toString();
  }

  /**
   * Update (replace) a property by ID
   */
  async UpdateProperty(ctx, id, address, city, property_size, owner_name, property_type) {
    const data = await ctx.stub.getState(id);
    if (!data || data.length === 0) throw new Error(`Property ${id} does not exist`);

    const current = JSON.parse(data.toString());

    // If city changed, update the composite index
    if (current.city !== city) {
      const oldIdx = ctx.stub.createCompositeKey('city~id', [current.city, id]);
      await ctx.stub.deleteState(oldIdx);
      const newIdx = ctx.stub.createCompositeKey('city~id', [city, id]);
      await ctx.stub.putState(newIdx, Buffer.from('\u0000'));
    }

    const updated = {
      docType: 'property',
      id, address, city, property_size, owner_name, property_type,
    };

    await ctx.stub.putState(id, Buffer.from(JSON.stringify(updated)));
    return JSON.stringify(updated);
  }

  /**
   * Return all properties
   * (filters to docType === 'property' in case other keys exist)
   */
  async QueryAllProperties(ctx) {
    const iterator = await ctx.stub.getStateByRange('', '');
    const results = await this._collectResults(iterator);
    const onlyProps = results
      .map(r => ({ Key: r.Key, Record: r.Record }))
      .filter(r => r.Record && r.Record.docType === 'property');
    return JSON.stringify(onlyProps);
  }

  /**
   * Search by city
   * - First tries CouchDB rich query
   * - Falls back to composite key scan for LevelDB
   */
  async QueryPropertiesByCity(ctx, city) {
    // Try rich query (CouchDB)
    const query = { selector: { docType: 'property', city } };
    try {
      const it = await ctx.stub.getQueryResult(JSON.stringify(query));
      const results = await this._collectResults(it);
      // results here are just Records (no Keys from rich query)
      return JSON.stringify(results.map(r => r.Record));
    } catch (e) {
      // Fallback: composite key scan (works on LevelDB)
      const it = await ctx.stub.getStateByPartialCompositeKey('city~id', [city]);
      const out = [];
      while (true) {
        const res = await it.next();
        if (res.value && res.value.key) {
          const attrs = ctx.stub.splitCompositeKey(res.value.key);
          const id = attrs.attributes[1];
          const propBytes = await ctx.stub.getState(id);
          if (propBytes && propBytes.length > 0) out.push(JSON.parse(propBytes.toString()));
        }
        if (res.done) { await it.close(); break; }
      }
      return JSON.stringify(out);
    }
  }

  /**
   * Helper: check existence
   */
  async PropertyExists(ctx, id) {
    const b = await ctx.stub.getState(id);
    return b && b.length > 0;
  }

  /**
   * Helper: iterate and parse results into [{ Key, Record }]
   */
  async _collectResults(iterator) {
    const out = [];
    while (true) {
      const res = await iterator.next();
      if (res.value && res.value.value) {
        const key = res.value.key;
        const str = res.value.value.toString('utf8');
        try {
          const rec = JSON.parse(str);
          out.push({ Key: key, Record: rec });
        } catch (err) {
          out.push({ Key: key, Record: str });
        }
      }
      if (res.done) {
        await iterator.close();
        break;
      }
    }
    return out;
  }
}

module.exports = PropertyContract;
