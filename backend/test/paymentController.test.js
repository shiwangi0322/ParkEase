const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const Module = require("node:module");
const test = require("node:test");

const state = {
  bookings: [],
  payments: [],
  queryLog: [],
  nextPaymentId: 1,
  failBookingUpdate: false,
};

const provider = {
  createdOrders: [],
  gatewayPayments: new Map(),
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function normalizeSql(sql) {
  return sql.replace(/\s+/g, " ").trim().toLowerCase();
}

const poolStub = {
  async connect() {
    let transactionSnapshot = null;

    return {
      async query(sql, values = []) {
        const statement = normalizeSql(sql);
        state.queryLog.push(statement);

        if (statement === "begin") {
          transactionSnapshot = {
            bookings: clone(state.bookings),
            payments: clone(state.payments),
            nextPaymentId: state.nextPaymentId,
          };
          return { rows: [] };
        }

        if (statement === "commit") {
          transactionSnapshot = null;
          return { rows: [] };
        }

        if (statement === "rollback") {
          if (transactionSnapshot) {
            state.bookings = transactionSnapshot.bookings;
            state.payments = transactionSnapshot.payments;
            state.nextPaymentId = transactionSnapshot.nextPaymentId;
            transactionSnapshot = null;
          }
          return { rows: [] };
        }

        if (statement.startsWith("select id, total_amount, status from bookings")) {
          const booking = state.bookings.find(
            (item) =>
              String(item.id) === String(values[0]) &&
              String(item.user_id) === String(values[1])
          );
          return { rows: booking ? [booking] : [] };
        }

        if (statement.startsWith("select id, booking_id, razorpay_order_id, amount, status from payments")) {
          const rows = state.payments.filter((payment) => {
            if (String(payment.booking_id) !== String(values[0])) {
              return false;
            }

            return (
              payment.provider === "razorpay" &&
              payment.status === "created"
            );
          });
          return { rows: rows.map((row) => ({ ...row })) };
        }

        if (statement.startsWith("insert into payments")) {
          const [booking_id, razorpay_order_id, amount] = values;
          const payment = {
            id: state.nextPaymentId++,
            booking_id,
            provider: "razorpay",
            razorpay_order_id,
            razorpay_payment_id: null,
            amount: String(amount),
            status: "created",
          };
          state.payments.push(payment);
          return { rows: [{ ...payment }] };
        }

        if (statement.startsWith("update payments")) {
          const [razorpay_payment_id, id] = values;
          const payment = state.payments.find(
            (item) =>
              String(item.id) === String(id) &&
              item.status === "created"
          );
          if (!payment) {
            return { rows: [] };
          }
          payment.razorpay_payment_id = razorpay_payment_id;
          payment.status = "paid";
          return { rows: [{ ...payment }] };
        }

        if (statement.startsWith("update bookings")) {
          const [id, user_id] = values;
          if (state.failBookingUpdate) {
            return { rows: [] };
          }
          const booking = state.bookings.find(
            (item) =>
              String(item.id) === String(id) &&
              String(item.user_id) === String(user_id) &&
              item.status === "pending"
          );
          if (!booking) {
            return { rows: [] };
          }
          booking.status = "confirmed";
          return { rows: [{ ...booking }] };
        }

        throw new Error(`Unexpected SQL in payment test: ${statement}`);
      },
      release() {},
    };
  },

  async query(sql, values = []) {
    const statement = normalizeSql(sql);
    state.queryLog.push(statement);

    if (statement.includes("where b.user_id = $1")) {
      return {
        rows: state.bookings
          .filter((booking) => String(booking.user_id) === String(values[0]))
          .map(({ id, user_id, status }) => ({
            booking_id: id,
            user_id,
            status,
          })),
      };
    }

    if (
      statement.startsWith("select slot_id, booking_date, start_time, end_time, status from bookings")
    ) {
      return {
        rows: state.bookings
          .filter((booking) => booking.status === "confirmed")
          .map(({ slot_id, booking_date, start_time, end_time, status }) => ({
            slot_id,
            booking_date,
            start_time,
            end_time,
            status,
          })),
      };
    }

    throw new Error(`Unexpected direct SQL in payment test: ${statement}`);
  },
};

class RazorpayStub {
  constructor() {
    this.orders = {
      create: async (options) => {
        provider.createdOrders.push(options);
        return {
          id: `order_${provider.createdOrders.length}`,
          ...options,
        };
      },
    };
    this.payments = {
      fetch: async (paymentId) => {
        const payment = provider.gatewayPayments.get(paymentId);
        if (!payment) {
          throw new Error("Payment not found in test provider");
        }
        return { ...payment };
      },
    };
  }
}

const originalLoad = Module._load;
Module._load = function loadWithPaymentStubs(request, parent, isMain) {
  if (request === "razorpay") {
    return RazorpayStub;
  }

  if (
    request === "../db" &&
    /controllers[\\/]paymentController\.js$/.test(parent.filename)
  ) {
    return poolStub;
  }

  if (
    request === "../db" &&
    /controllers[\\/]bookingController\.js$/.test(parent.filename)
  ) {
    return poolStub;
  }

  return originalLoad.call(this, request, parent, isMain);
};

process.env.RAZORPAY_KEY_ID = "rzp_test_placeholder";
process.env.RAZORPAY_KEY_SECRET = "test-only-secret";

const {
  createPaymentOrder,
  verifyPayment,
} = require("../controllers/paymentController");
const {
  getBookings,
  getBookingAvailability,
} = require("../controllers/bookingController");
const bookingRoutes = require("../routes/bookingRoutes");

Module._load = originalLoad;

function createResponse() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

function seedBooking({
  id = 21,
  user_id = 7,
  total_amount = "125.50",
  status = "pending",
} = {}) {
  state.bookings.push({
    id,
    user_id,
    total_amount,
    status,
    slot_id: 3,
    booking_date: "2026-12-10",
    start_time: "10:00",
    end_time: "11:00",
  });
}

function seedPayment({
  id = 1,
  booking_id = 21,
  razorpay_order_id = "order_existing",
  amount = "125.50",
  status = "created",
} = {}) {
  state.payments.push({
    id,
    booking_id,
    provider: "razorpay",
    razorpay_order_id,
    razorpay_payment_id: null,
    amount,
    status,
  });
}

function signatureFor(orderId, paymentId) {
  return crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
}

function requestForVerification({
  booking_id = 21,
  user_id = 7,
  order_id = "order_existing",
  payment_id = "pay_existing",
} = {}) {
  provider.gatewayPayments.set(payment_id, {
    id: payment_id,
    order_id,
    amount: 12550,
    currency: "INR",
    status: "captured",
  });

  return {
    user: { id: user_id },
    body: {
      booking_id,
      razorpay_order_id: order_id,
      razorpay_payment_id: payment_id,
      razorpay_signature: signatureFor(order_id, payment_id),
    },
  };
}

test.beforeEach(() => {
  state.bookings = [];
  state.payments = [];
  state.queryLog = [];
  state.nextPaymentId = 1;
  state.failBookingUpdate = false;
  provider.createdOrders = [];
  provider.gatewayPayments.clear();
});

test("creates an order using the stored booking total, ignoring the submitted amount", async () => {
  seedBooking();
  const res = createResponse();

  await createPaymentOrder(
    {
      user: { id: 7 },
      body: { booking_id: 21, amount: 0.01 },
    },
    res
  );

  assert.equal(res.statusCode, 201);
  assert.equal(provider.createdOrders.length, 1);
  assert.equal(provider.createdOrders[0].amount, 12550);
  assert.equal(provider.createdOrders[0].currency, "INR");
  assert.equal(state.payments[0].amount, "125.50");
  assert.ok(state.queryLog.includes("begin"));
  assert.ok(state.queryLog.includes("commit"));
});

test("cannot create an order for another user's booking", async () => {
  seedBooking({ user_id: 8 });
  const res = createResponse();

  await createPaymentOrder(
    { user: { id: 7 }, body: { booking_id: 21, amount: 0.01 } },
    res
  );

  assert.equal(res.statusCode, 404);
  assert.equal(provider.createdOrders.length, 0);
  assert.equal(state.payments.length, 0);
});

test("reuses one active order and rejects multiple existing active attempts", async () => {
  seedBooking();
  seedPayment();
  let res = createResponse();

  await createPaymentOrder(
    { user: { id: 7 }, body: { booking_id: 21 } },
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.order.id, "order_existing");
  assert.equal(provider.createdOrders.length, 0);

  seedPayment({ id: 2, razorpay_order_id: "order_second" });
  res = createResponse();
  await createPaymentOrder(
    { user: { id: 7 }, body: { booking_id: 21 } },
    res
  );

  assert.equal(res.statusCode, 409);
  assert.equal(provider.createdOrders.length, 0);
});

test("verification requires the authenticated user to own the booking", async () => {
  seedBooking({ user_id: 8 });
  seedPayment();
  const res = createResponse();

  await verifyPayment(requestForVerification({ user_id: 7 }), res);

  assert.equal(res.statusCode, 404);
  assert.equal(state.payments[0].status, "created");
  assert.equal(state.bookings[0].status, "pending");
  assert.ok(state.queryLog.includes("rollback"));
});

test("verification refuses to process a booking with multiple active orders", async () => {
  seedBooking();
  seedPayment();
  seedPayment({ id: 2, razorpay_order_id: "order_second" });
  const res = createResponse();

  await verifyPayment(requestForVerification(), res);

  assert.equal(res.statusCode, 409);
  assert.equal(state.payments[0].status, "created");
  assert.equal(state.payments[1].status, "created");
  assert.equal(state.bookings[0].status, "pending");
});

test("verification rejects mismatched provider amount or currency", async (t) => {
  for (const change of [
    { amount: 100 },
    { currency: "USD" },
    { order_id: "order_different" },
  ]) {
    await t.test(JSON.stringify(change), async () => {
      seedBooking();
      seedPayment();
      const req = requestForVerification();
      Object.assign(provider.gatewayPayments.get("pay_existing"), change);
      const res = createResponse();

      await verifyPayment(req, res);

      assert.equal(res.statusCode, 400);
      assert.equal(state.payments[0].status, "created");
      assert.equal(state.bookings[0].status, "pending");
    });
  }
});

test("verification rejects an invalid signature before updating payment state", async () => {
  seedBooking();
  seedPayment();
  const req = requestForVerification();
  req.body.razorpay_signature = "0".repeat(64);
  const res = createResponse();

  await verifyPayment(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(state.payments[0].status, "created");
  assert.equal(state.bookings[0].status, "pending");
  assert.ok(!state.queryLog.includes("begin"));
});

test("successful verification updates payment and booking, and duplicate callbacks are rejected", async () => {
  seedBooking();
  seedPayment();
  const req = requestForVerification();
  const firstResponse = createResponse();

  await verifyPayment(req, firstResponse);

  assert.equal(firstResponse.statusCode, 200);
  assert.equal(state.payments[0].status, "paid");
  assert.equal(state.payments[0].razorpay_payment_id, "pay_existing");
  assert.equal(state.bookings[0].status, "confirmed");
  assert.ok(state.queryLog.includes("commit"));

  const duplicateResponse = createResponse();
  await verifyPayment(req, duplicateResponse);

  assert.equal(duplicateResponse.statusCode, 409);
  assert.equal(state.payments[0].status, "paid");
  assert.equal(state.bookings[0].status, "confirmed");
});

test("cancelled and confirmed bookings cannot be confirmed by an old callback", async (t) => {
  for (const status of ["cancelled", "confirmed"]) {
    await t.test(status, async () => {
      seedBooking({ status });
      seedPayment();
      const res = createResponse();

      await verifyPayment(requestForVerification(), res);

      assert.equal(res.statusCode, 409);
      assert.equal(state.payments[0].status, "created");
      assert.equal(state.bookings[0].status, status);
    });
  }
});

test("payment and booking changes roll back together when booking confirmation fails", async () => {
  seedBooking();
  seedPayment();
  state.failBookingUpdate = true;
  const res = createResponse();

  await verifyPayment(requestForVerification(), res);

  assert.equal(res.statusCode, 409);
  assert.equal(state.payments[0].status, "created");
  assert.equal(state.bookings[0].status, "pending");
  assert.ok(state.queryLog.includes("rollback"));
});

test("GET /api/bookings is authenticated and only queries the caller's records", async () => {
  seedBooking({ id: 21, user_id: 7 });
  seedBooking({ id: 22, user_id: 8 });
  const route = bookingRoutes.stack.find(
    (layer) => layer.route?.path === "/bookings"
  );
  const res = createResponse();

  await getBookings({ user: { id: 7 } }, res);

  assert.equal(route.route.stack.length, 2);
  assert.equal(route.route.stack[0].name, "authenticateToken");
  assert.deepEqual(res.body.map((booking) => booking.booking_id), [21]);
  assert.ok(state.queryLog.some((sql) => sql.includes("where b.user_id = $1")));
});

test("public booking availability only returns confirmed slot-time fields", async () => {
  seedBooking({ status: "confirmed" });
  seedBooking({ id: 22, user_id: 8, status: "pending" });
  const res = createResponse();

  await getBookingAvailability({}, res);

  assert.deepEqual(res.body, [{
    slot_id: 3,
    booking_date: "2026-12-10",
    start_time: "10:00",
    end_time: "11:00",
    status: "confirmed",
  }]);
  assert.ok(state.queryLog.some((sql) => sql.startsWith("select slot_id")));
});
