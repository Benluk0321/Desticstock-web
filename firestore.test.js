const {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} = require("@firebase/rules-unit-testing");
const { test, before, after, beforeEach } = require("node:test");
const fs = require("node:fs");

let testEnv;
const PROJECT_ID = process.env.GCP_PROJECT || "demo-no-project";
const ALICE_UID = "alice_mayordent_01";
const BOB_UID = "bob_mayordent_02";
const CAROL_COM_UID = "carol_mayordent_com_04";
const GMAIL_UID = "benluk_gmail_05";
const OUTSIDER_UID = "outsider_other_03";

const ALICE_TOKEN = { email: "alice@mayordent.cl", email_verified: true };
const BOB_TOKEN = { email: "bob@mayordent.cl", email_verified: true };
const CAROL_COM_TOKEN = { email: "carol@mayordent.com", email_verified: true };
const GMAIL_TOKEN = { email: "benluk0321@gmail.com", email_verified: true };
const UNAUTHORIZED_DOMAIN_TOKEN = { email: "outsider@outlook.com", email_verified: true };
const SPOOFED_DOMAIN_TOKEN = { email: "hacker@mayordent.cl.evil.com", email_verified: true };
const SPOOFED_GMAIL_TOKEN = { email: "hacker@gmail.com.evil.com", email_verified: true };
const UNVERIFIED_MAYORDENT_TOKEN = { email: "alice@mayordent.cl", email_verified: false };
const UNVERIFIED_GMAIL_TOKEN = { email: "benluk0321@gmail.com", email_verified: false };

const [emulatorHost, emulatorPortStr] = (
  process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8085"
).split(":");
const emulatorPort = parseInt(emulatorPortStr, 10);

const pastTime = (offsetMs = 5000) => new Date(Date.now() - offsetMs);

const validProductPayload = (ts = pastTime()) => ({
  name: "Resina Filtek Z250 XT (3M)",
  description: "Resina compuesta nanohibrida universal.",
  category: "Restauradora",
  stock: 45,
  minStock: 15,
  unit: "Jeringa 4g",
  price: 28500.0,
  cost: 18000.0,
  lot: "LOT2026A",
  expiry: "2027-08-15",
  location: "Estante A-3",
  supplier: "3M Chile",
  createdAt: ts,
  updatedAt: ts,
});

const validRouteStopPayload = (ts = pastTime()) => ({
  sequence: 1,
  clientName: "Clinica Dental Providencia",
  address: "Av. Providencia 1244, Oficina 402",
  city: "Santiago",
  contactName: "Dra. Valeria Soto",
  contactPhone: "+56 9 8234 5511",
  itemsSummary: "2x Resina Filtek Z250 XT",
  driverName: "Luis Herrera",
  status: "PENDIENTE",
  notes: "Entregar en recepcion",
  createdAt: ts,
  updatedAt: ts,
});

const validStockAlertPayload = (ts = pastTime()) => ({
  productId: "prod_1",
  productName: "Anestesia Tubocaina 2%",
  lot: "LOT8832",
  expiry: "2026-07-10",
  currentStock: 3,
  minStock: 20,
  alertType: "QUIEBRE_STOCK",
  severity: "CRITICA",
  message: "Stock critico detectado por vendedor.",
  reportedByRole: "VENDEDOR",
  status: "ACTIVA",
  createdAt: ts,
  updatedAt: ts,
});

const validWarehouseOrderPayload = (ts = pastTime()) => ({
  orderCode: "ORD-2026-101",
  orderType: "REPOSICION",
  productName: "Anestesia Tubocaina 2%",
  lot: "LOT8832",
  quantity: 30,
  targetDestination: "Laboratorio Septodont",
  notes: "Reposicion urgente",
  status: "PENDIENTE",
  createdByRole: "BODEGUERO",
  createdAt: ts,
  updatedAt: ts,
});

before(async () => {
  const rules = fs.readFileSync("./firestore.rules", "utf8");
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules,
      host: emulatorHost,
      port: emulatorPort,
    },
  });
});

after(async () => {
  if (testEnv) {
    await testEnv.cleanup();
  }
});

beforeEach(async () => {
  if (testEnv) {
    await testEnv.clearFirestore();
  }
});

test("Domain enforcement: allows verified @mayordent.cl, @mayordent.com & @gmail.com; blocks other domains, spoofed, and unverified", async () => {
  const unauthDb = testEnv.unauthenticatedContext().firestore();
  const outsiderDb = testEnv.authenticatedContext(OUTSIDER_UID, UNAUTHORIZED_DOMAIN_TOKEN).firestore();
  const spoofedDb = testEnv.authenticatedContext(OUTSIDER_UID, SPOOFED_DOMAIN_TOKEN).firestore();
  const spoofedGmailDb = testEnv.authenticatedContext(OUTSIDER_UID, SPOOFED_GMAIL_TOKEN).firestore();
  const unverifiedDb = testEnv.authenticatedContext(ALICE_UID, UNVERIFIED_MAYORDENT_TOKEN).firestore();
  const unverifiedGmailDb = testEnv.authenticatedContext(GMAIL_UID, UNVERIFIED_GMAIL_TOKEN).firestore();
  const carolComDb = testEnv.authenticatedContext(CAROL_COM_UID, CAROL_COM_TOKEN).firestore();
  const gmailDb = testEnv.authenticatedContext(GMAIL_UID, GMAIL_TOKEN).firestore();

  await assertFails(unauthDb.collection("users").doc(ALICE_UID).collection("products").get());
  await assertFails(outsiderDb.collection("users").doc(OUTSIDER_UID).collection("products").get());
  await assertFails(
    outsiderDb.collection("users").doc(OUTSIDER_UID).collection("products").doc("p1").set(validProductPayload())
  );
  await assertFails(spoofedDb.collection("users").doc(OUTSIDER_UID).collection("products").get());
  await assertFails(spoofedGmailDb.collection("users").doc(OUTSIDER_UID).collection("products").get());
  await assertFails(
    unverifiedDb.collection("users").doc(ALICE_UID).collection("products").doc("p1").set(validProductPayload())
  );
  await assertFails(
    unverifiedGmailDb.collection("users").doc(GMAIL_UID).collection("products").doc("p1").set(validProductPayload())
  );

  // Verified @mayordent.com user succeeds on their own workspace
  await assertSucceeds(
    carolComDb.collection("users").doc(CAROL_COM_UID).set({
      userId: CAROL_COM_UID,
      email: "carol@mayordent.com",
      displayName: "Carol Mayordent",
      activeRole: "VENDEDOR",
      createdAt: pastTime(10000),
      updatedAt: pastTime(10000),
    })
  );
  await assertSucceeds(
    carolComDb.collection("users").doc(CAROL_COM_UID).collection("products").doc("p_com_1").set(validProductPayload())
  );

  // Verified @gmail.com user succeeds on their own workspace
  await assertSucceeds(
    gmailDb.collection("users").doc(GMAIL_UID).set({
      userId: GMAIL_UID,
      email: "benluk0321@gmail.com",
      displayName: "Usuario Gmail",
      activeRole: "ADMIN",
      createdAt: pastTime(10000),
      updatedAt: pastTime(10000),
    })
  );
  await assertSucceeds(
    gmailDb.collection("users").doc(GMAIL_UID).collection("products").doc("p_gmail_1").set(validProductPayload())
  );
});

test("UserProfile: verified authorized owner can create/update profile; unauthorized email domain rejected", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID, ALICE_TOKEN).firestore();
  const bobDb = testEnv.authenticatedContext(BOB_UID, BOB_TOKEN).firestore();
  const ts = pastTime(10000);

  await assertSucceeds(
    aliceDb.collection("users").doc(ALICE_UID).set({
      userId: ALICE_UID,
      email: "alice@mayordent.cl",
      displayName: "Dra. Alice Mayordent",
      activeRole: "ADMIN",
      createdAt: ts,
      updatedAt: ts,
    })
  );

  // Reject profile email field outside allowed domains
  await assertFails(
    aliceDb.collection("users").doc(ALICE_UID).update({
      email: "alice@outlook.com",
      updatedAt: pastTime(1000),
    })
  );

  // Cross-user isolation between two valid users
  await assertFails(bobDb.collection("users").doc(ALICE_UID).get());
  await assertFails(aliceDb.collection("users").get());
});

test("Products: verified @mayordent.cl CRUD, partial stock update, and cross-user denial", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID, ALICE_TOKEN).firestore();
  const bobDb = testEnv.authenticatedContext(BOB_UID, BOB_TOKEN).firestore();
  const ts = pastTime(10000);

  await assertSucceeds(aliceDb.collection("users").doc(ALICE_UID).collection("products").get());

  await assertSucceeds(
    aliceDb.collection("users").doc(ALICE_UID).collection("products").doc("prod_1").set(validProductPayload(ts))
  );

  await assertSucceeds(
    aliceDb.collection("users").doc(ALICE_UID).collection("products").doc("prod_1").update({
      stock: 30,
      updatedAt: pastTime(1000),
    })
  );

  await assertFails(
    aliceDb.collection("users").doc(ALICE_UID).collection("products").doc("prod_2").set({
      ...validProductPayload(ts),
      id: "prod_2",
    })
  );

  await assertFails(bobDb.collection("users").doc(ALICE_UID).collection("products").get());
});

test("RouteStops: driver delivery update, terminal lock, and verified @mayordent.cl admin override", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID, ALICE_TOKEN).firestore();
  const ts = pastTime(15000);
  const stopRef = aliceDb.collection("users").doc(ALICE_UID).collection("routeStops").doc("stop_1");

  await assertSucceeds(stopRef.set(validRouteStopPayload(ts)));
  await assertSucceeds(
    stopRef.update({
      status: "ENTREGADO",
      notes: "Recibido conforme",
      photoBase64: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
      deliveredAt: pastTime(2000),
      updatedAt: pastTime(2000),
    })
  );

  // Driver can attach/update proof photo after ENTREGADO without changing status
  await assertSucceeds(
    stopRef.update({
      photoBase64: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
      updatedAt: pastTime(1500),
    })
  );

  // Non-admin still cannot change status after ENTREGADO
  await assertFails(stopRef.update({ status: "PENDIENTE", updatedAt: pastTime(1000) }));

  // Register Alice in /admins/{uid} -> admin override works for verified @mayordent.cl admin
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await ctx.firestore().collection("admins").doc(ALICE_UID).set({ enabled: true });
  });
  await assertSucceeds(
    stopRef.update({
      status: "INCIDENCIA",
      notes: "Reabierto por admin @mayordent.cl",
      updatedAt: pastTime(500),
    })
  );
});

test("StockAlerts and WarehouseOrders: verified @mayordent.cl lifecycle & terminal locks", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID, ALICE_TOKEN).firestore();
  const ts = pastTime(10000);

  const alertRef = aliceDb.collection("users").doc(ALICE_UID).collection("stockAlerts").doc("alert_1");
  await assertSucceeds(alertRef.set(validStockAlertPayload(ts)));
  await assertSucceeds(alertRef.update({ status: "RESUELTA", updatedAt: pastTime(1000) }));
  await assertFails(alertRef.update({ status: "ACTIVA", updatedAt: pastTime(500) }));

  const orderRef = aliceDb.collection("users").doc(ALICE_UID).collection("warehouseOrders").doc("ord_1");
  await assertSucceeds(orderRef.set(validWarehouseOrderPayload(ts)));
  await assertSucceeds(orderRef.update({ status: "COMPLETADO", notes: "Listo", updatedAt: pastTime(1000) }));
  await assertFails(orderRef.update({ status: "PENDIENTE", updatedAt: pastTime(500) }));
});
