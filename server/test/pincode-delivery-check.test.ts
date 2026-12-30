import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { closeDb, execute, type Db } from '../db.js';
import {
  checkProductPincodeDelivery,
  lookupIndianPincode,
  resetPincodeServiceCaches,
} from '../lib/pincodeService.js';
import { IDS, resetDb, seedFixtures, setupTestApp } from './helpers.js';

let app: Express;
let db: Db;

beforeAll(() => {
  ({ app, db } = setupTestApp());
});

afterAll(() => {
  closeDb();
});

beforeEach(() => {
  resetDb(db);
  seedFixtures(db);
  resetPincodeServiceCaches();
});

describe('real PIN code lookup & product delivery serviceability', () => {
  it('resolves valid Indian PINs from India Post directory (preferring Delivery PO) and caches hits', async () => {
    const mockFetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(
      new Response(
        JSON.stringify([
          {
            Status: 'Success',
            Message: 'Number of pincode(s) found:2',
            PostOffice: [
              {
                Name: 'Sansad Marg',
                DeliveryStatus: 'Non-Delivery',
                District: 'Central Delhi',
                Block: 'New Delhi',
                State: 'Delhi',
              },
              {
                Name: 'New Delhi GPO',
                DeliveryStatus: 'Delivery',
                District: 'New Delhi',
                Block: 'New Delhi',
                State: 'Delhi',
              },
            ],
          },
        ]),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const first = await lookupIndianPincode('110001', mockFetch);
    expect(first).toEqual({
      status: 'found',
      location: {
        city: 'New Delhi',
        district: 'New Delhi',
        state: 'Delhi',
        postOffice: 'New Delhi GPO',
        country: 'India',
      },
    });
    expect(mockFetch).toHaveBeenCalledTimes(1);

    const second = await lookupIndianPincode('110001', mockFetch);
    expect(second).toEqual(first);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('rejects non-existent PINs cleanly while failing open when India Post times out', async () => {
    const notFoundFetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(
      new Response(JSON.stringify([{ Status: 'Error', Message: 'No records found', PostOffice: null }]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    expect(await lookupIndianPincode('999999', notFoundFetch)).toEqual({ status: 'not_found' });
    expect(await lookupIndianPincode('999999', notFoundFetch)).toEqual({ status: 'not_found' });
    expect(notFoundFetch).toHaveBeenCalledTimes(1);

    const badFormatFetch = vi.fn<typeof globalThis.fetch>();
    expect(await lookupIndianPincode('001122', badFormatFetch)).toEqual({ status: 'not_found' });
    expect(badFormatFetch).not.toHaveBeenCalled();

    const failingFetch = vi.fn<typeof globalThis.fetch>().mockRejectedValue(new Error('network timeout'));
    expect(await lookupIndianPincode('176095', failingFetch)).toEqual({ status: 'unavailable' });
  });

  it('returns real location + clean non-contradictory ETA for OWN_DELIVERY and enforces restricted zones & non-existent PINs', async () => {
    execute(
      db,
      `INSERT INTO products (
         id, seller_id, category_id, name, slug, short_description, description,
         price_paise, unit, weight_g, sku, status, fulfilment_method, handling_days, shipping_config_json
       ) VALUES (
         'prd_own_pan', ?, ?, 'Crochet Potli Bag', 'crochet-potli-pan',
         'Handmade potli', 'Detailed handmade crochet potli description.',
         30300, 'piece', 120, 'OWN-PAN-1', 'approved', 'OWN_DELIVERY', 1, ?
       )`,
      IDS.seller,
      IDS.category,
      JSON.stringify({
        fulfilmentMethod: 'OWN_DELIVERY',
        deliveryArea: 'Pan-India (Own Delivery)',
        serviceablePincodes: [],
        deliveryChargePaise: 1900,
        estimatedDeliveryDays: '4–7 days',
      }),
    );
    execute(db, "INSERT INTO inventory (product_id, quantity) VALUES ('prd_own_pan', 10)");

    const okResult = await checkProductPincodeDelivery(
      db,
      { productSlugOrId: 'crochet-potli-pan', pincode: '176095' },
      {
        lookupPincode: async () => ({
          status: 'found',
          location: {
            city: 'Jaisinghpur',
            district: 'Kangra',
            state: 'Himachal Pradesh',
            postOffice: 'Jaisinghpur (Kangra)',
            country: 'India',
          },
        }),
      },
    );

    expect(okResult.validPincode).toBe(true);
    expect(okResult.serviceable).toBe(true);
    expect(okResult.verificationSource).toBe('india_post_and_seller_rules');
    expect(okResult.location?.district).toBe('Kangra');
    expect(okResult.shippingFeePaise).toBe(1900);
    expect(okResult.shippingFeeLabel).toBe('₹19 Own Delivery fee');
    expect(okResult.etaText).toBe('Expected in 4–7 days · Pan-India (Own Delivery)');
    expect(okResult.message).not.toContain('Himachal Express');
    expect(okResult.message).not.toContain('2–4');

    const fakePin = await checkProductPincodeDelivery(
      db,
      { productSlugOrId: 'crochet-potli-pan', pincode: '999999' },
      { lookupPincode: async () => ({ status: 'not_found' }) },
    );
    expect(fakePin.validPincode).toBe(false);
    expect(fakePin.serviceable).toBe(false);
    expect(fakePin.verificationSource).toBe('india_post_invalid');

    // Restricted local zone blocks outside PINs even if real in India Post
    execute(
      db,
      `UPDATE products SET shipping_config_json = ? WHERE id = 'prd_own_pan'`,
      JSON.stringify({
        fulfilmentMethod: 'OWN_DELIVERY',
        deliveryArea: 'Shimla Local',
        serviceablePincodes: ['171001', '171002'],
        deliveryChargePaise: 1500,
        estimatedDeliveryDays: '1–2 days',
      }),
    );
    const outOfZone = await checkProductPincodeDelivery(
      db,
      { productSlugOrId: 'crochet-potli-pan', pincode: '176095' },
      {
        lookupPincode: async () => ({
          status: 'found',
          location: { city: 'Jaisinghpur', district: 'Kangra', state: 'Himachal Pradesh', postOffice: 'Harrot', country: 'India' },
        }),
      },
    );
    expect(outOfZone.validPincode).toBe(true);
    expect(outOfZone.serviceable).toBe(false);
    expect(outOfZone.message).toContain('outside that local zone');
  });

  it('uses live Shiprocket serviceability and seller pickup PIN for SHIPROCKET products, respecting quantity shipping thresholds', async () => {
    execute(
      db,
      `INSERT INTO seller_pickup_locations (
         id, seller_id, nickname, shiprocket_location_name, contact_name, email, phone, line1, city, state, pincode,
         is_verified, is_approved, is_default, is_active
       ) VALUES ('pkl_kullu', ?, 'Bhuntar Hub', 'Bhuntar_Hub', 'Ramesh', 'r@example.com', '9816000001', 'NH 3 Bhuntar', 'Bhuntar', 'Himachal Pradesh', '175125', 1, 1, 1, 1)`,
      IDS.seller,
    );
    execute(db, "UPDATE products SET weight_g = 400, handling_days = 2, price_paise = 25000, pickup_location_id = 'pkl_kullu' WHERE id = ?", IDS.product);

    const mockShiprocket = vi.fn().mockResolvedValue({
      serviceable: true,
      fastestDays: 2,
      cheapestRupees: 58,
      couriers: [
        {
          courierCompanyId: 51,
          courierName: 'Xpressbees Air',
          freightChargeRupees: 58,
          estimatedDeliveryDays: 2,
          rating: 4.5,
          isSurface: false,
        },
      ],
    });

    const srSingle = await checkProductPincodeDelivery(
      db,
      { productSlugOrId: 'test-shawl', pincode: '176095', quantity: 1 },
      {
        lookupPincode: async () => ({
          status: 'found',
          location: { city: 'Jaisinghpur', district: 'Kangra', state: 'Himachal Pradesh', postOffice: 'Jaisinghpur', country: 'India' },
        }),
        checkShiprocket: mockShiprocket,
        shiprocketConfigured: true,
      },
    );

    expect(mockShiprocket).toHaveBeenCalledWith({
      pickupPincode: '175125',
      deliveryPincode: '176095',
      weightG: 400,
      cod: true,
    });
    expect(srSingle.serviceable).toBe(true);
    expect(srSingle.verificationSource).toBe('shiprocket_live');
    expect(srSingle.courierName).toBe('Xpressbees Air');
    expect(srSingle.availableCouriersCount).toBe(1);
    expect(srSingle.pickupPincode).toBe('175125');
    expect(srSingle.estimatedDaysMin).toBe(3);
    expect(srSingle.estimatedDaysMax).toBe(4);
    expect(srSingle.shippingFeePaise).toBeGreaterThan(0);

    // Ordering 2 units crosses free shipping threshold (25000 * 2 = 50000 >= 39900)
    const srTwo = await checkProductPincodeDelivery(
      db,
      { productSlugOrId: 'test-shawl', pincode: '176095', quantity: 2 },
      {
        lookupPincode: async () => ({
          status: 'found',
          location: { city: 'Jaisinghpur', district: 'Kangra', state: 'Himachal Pradesh', postOffice: 'Jaisinghpur', country: 'India' },
        }),
        checkShiprocket: mockShiprocket,
        shiprocketConfigured: true,
      },
    );
    expect(srTwo.shippingFeePaise).toBe(0);
    expect(srTwo.shippingFeeLabel).toBe('Free Shipping');

    // Unserviceable Shiprocket route returns serviceable: false
    const srBlocked = await checkProductPincodeDelivery(
      db,
      { productSlugOrId: 'test-shawl', pincode: '790001' },
      {
        lookupPincode: async () => ({
          status: 'found',
          location: { city: 'Itanagar', district: 'Papum Pare', state: 'Arunachal Pradesh', postOffice: 'Itanagar', country: 'India' },
        }),
        checkShiprocket: async () => ({ serviceable: false, couriers: [], fastestDays: 0, cheapestRupees: 0 }),
        shiprocketConfigured: true,
      },
    );
    expect(srBlocked.validPincode).toBe(true);
    expect(srBlocked.serviceable).toBe(false);
    expect(srBlocked.verificationSource).toBe('shiprocket_live');
  });

  it('serves GET /api/products/:slug/delivery-check and validates parameters cleanly', async () => {
    const badRes = await request(app).get('/api/products/test-shawl/delivery-check?pincode=001122');
    expect(badRes.status).toBe(400);

    const missingProduct = await request(app).get('/api/products/no-such-slug/delivery-check?pincode=176095');
    expect(missingProduct.status).toBe(404);

    const okRes = await request(app).get('/api/products/test-shawl/delivery-check?pincode=176095&quantity=1');
    expect(okRes.status).toBe(200);
    expect(okRes.body.delivery.pincode).toBe('176095');
    expect(okRes.body.delivery.serviceable).toBe(true);
    expect(okRes.body.delivery.pickupPincode).toBe('171001');
  });
});
