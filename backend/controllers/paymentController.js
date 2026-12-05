const Razorpay = require("razorpay");
const crypto = require("crypto");
const pool = require("../db");

const CURRENCY = "INR";

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

function getAmountInPaise(amount) {
  const numericAmount = Number(amount);

  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    return null;
  }

  const amountInPaise = Math.round(numericAmount * 100);

  if (!Number.isSafeInteger(amountInPaise) || amountInPaise <= 0) {
    return null;
  }

  return amountInPaise;
}

async function rollback(client, transactionStarted) {
  if (!transactionStarted) {
    return;
  }

  try {
    await client.query("ROLLBACK");
  } catch (error) {
    console.error("Payment transaction rollback error:", error);
  }
}

const createPaymentOrder = async (req, res) => {
  const bookingId = Number(req.body?.booking_id);

  if (!Number.isSafeInteger(bookingId) || bookingId <= 0) {
    return res.status(400).json({
      message: "A valid booking_id is required",
    });
  }

  let client;
  let transactionStarted = false;

  try {
    client = await pool.connect();
    await client.query("BEGIN");
    transactionStarted = true;

    const bookingResult = await client.query(
      `
      SELECT id, total_amount, status
      FROM bookings
      WHERE id = $1
        AND user_id = $2
      FOR UPDATE
      `,
      [bookingId, req.user.id]
    );

    if (bookingResult.rows.length === 0) {
      await rollback(client, transactionStarted);
      transactionStarted = false;
      return res.status(404).json({
        message: "Booking not found",
      });
    }

    const booking = bookingResult.rows[0];
    if (booking.status !== "pending") {
      await rollback(client, transactionStarted);
      transactionStarted = false;
      return res.status(409).json({
        message: "Only pending bookings can be paid",
      });
    }

    const amountInPaise = getAmountInPaise(booking.total_amount);
    if (!amountInPaise) {
      await rollback(client, transactionStarted);
      transactionStarted = false;
      return res.status(400).json({
        message: "Booking has an invalid payment amount",
      });
    }

    const existingPayments = await client.query(
      `
      SELECT id, booking_id, razorpay_order_id, amount, status
      FROM payments
      WHERE booking_id = $1
        AND status = 'created'
      ORDER BY created_at ASC
      FOR UPDATE
      `,
      [bookingId]
    );

    if (existingPayments.rows.length > 1) {
      await rollback(client, transactionStarted);
      transactionStarted = false;
      return res.status(409).json({
        message: "Multiple active payment attempts exist for this booking",
      });
    }

    if (existingPayments.rows.length === 1) {
      const existingPayment = existingPayments.rows[0];
      const existingAmountInPaise = getAmountInPaise(existingPayment.amount);

      if (existingAmountInPaise !== amountInPaise) {
        await rollback(client, transactionStarted);
        transactionStarted = false;
        return res.status(409).json({
          message: "An active payment attempt has a different amount",
        });
      }

      await client.query("COMMIT");
      transactionStarted = false;

      return res.json({
        message: "Existing payment order returned",
        order: {
          id: existingPayment.razorpay_order_id,
          amount: amountInPaise,
          currency: CURRENCY,
          receipt: `booking_${bookingId}`,
        },
        payment: existingPayment,
        key_id: process.env.RAZORPAY_KEY_ID,
      });
    }

    const order = await razorpay.orders.create({
      amount: amountInPaise,
      currency: CURRENCY,
      receipt: `booking_${bookingId}`,
    });

    const paymentResult = await client.query(
      `
      INSERT INTO payments
      (
        booking_id,
        provider,
        razorpay_order_id,
        amount,
        status
      )
      VALUES ($1, 'razorpay', $2, $3, 'created')
      RETURNING *
      `,
      [bookingId, order.id, booking.total_amount]
    );

    await client.query("COMMIT");
    transactionStarted = false;

    return res.status(201).json({
      message: "Payment order created",
      order,
      payment: paymentResult.rows[0],
      key_id: process.env.RAZORPAY_KEY_ID,
    });
  } catch (error) {
    await rollback(client, transactionStarted);
    console.error("Create payment order error:", error);

    return res.status(500).json({
      message: "Failed to create payment order",
    });
  } finally {
    if (client) {
      client.release();
    }
  }
};

const verifyPayment = async (req, res) => {
  const {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
  } = req.body || {};
  const bookingId = Number(req.body?.booking_id);

  if (
    !razorpay_order_id ||
    !razorpay_payment_id ||
    !Number.isSafeInteger(bookingId) ||
    bookingId <= 0 ||
    typeof razorpay_signature !== "string" ||
    !/^[a-f\d]{64}$/i.test(razorpay_signature)
  ) {
    return res.status(400).json({
      message: "Payment verification data is incomplete or invalid",
    });
  }

  let client;
  let transactionStarted = false;

  try {
    const generatedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const expectedSignature = Buffer.from(generatedSignature, "hex");
    const receivedSignature = Buffer.from(razorpay_signature, "hex");

    if (!crypto.timingSafeEqual(expectedSignature, receivedSignature)) {
      return res.status(400).json({
        message: "Invalid payment signature",
      });
    }

    const gatewayPayment = await razorpay.payments.fetch(
      razorpay_payment_id
    );

    if (
      gatewayPayment.id !== razorpay_payment_id ||
      gatewayPayment.order_id !== razorpay_order_id ||
      gatewayPayment.currency !== CURRENCY ||
      gatewayPayment.status !== "captured"
    ) {
      return res.status(400).json({
        message: "Razorpay payment details do not match",
      });
    }

    client = await pool.connect();
    await client.query("BEGIN");
    transactionStarted = true;

    const bookingResult = await client.query(
      `
      SELECT id, total_amount, status
      FROM bookings
      WHERE id = $1
        AND user_id = $2
      FOR UPDATE
      `,
      [bookingId, req.user.id]
    );

    if (bookingResult.rows.length === 0) {
      await rollback(client, transactionStarted);
      transactionStarted = false;
      return res.status(404).json({
        message: "Booking not found",
      });
    }

    const booking = bookingResult.rows[0];
    if (booking.status !== "pending") {
      await rollback(client, transactionStarted);
      transactionStarted = false;
      return res.status(409).json({
        message: "Booking is no longer awaiting payment",
      });
    }

    const amountInPaise = getAmountInPaise(booking.total_amount);
    if (
      !amountInPaise ||
      Number(gatewayPayment.amount) !== amountInPaise
    ) {
      await rollback(client, transactionStarted);
      transactionStarted = false;
      return res.status(400).json({
        message: "Payment amount does not match the booking total",
      });
    }

    const paymentResult = await client.query(
      `
      SELECT id, booking_id, razorpay_order_id, amount, status
      FROM payments
      WHERE booking_id = $1
        AND provider = 'razorpay'
        AND status = 'created'
      FOR UPDATE
      `,
      [bookingId]
    );

    if (
      paymentResult.rows.length !== 1 ||
      paymentResult.rows[0].razorpay_order_id !== razorpay_order_id
    ) {
      await rollback(client, transactionStarted);
      transactionStarted = false;
      return res.status(409).json({
        message: "Payment order is not active or was already verified",
      });
    }

    const payment = paymentResult.rows[0];
    if (getAmountInPaise(payment.amount) !== amountInPaise) {
      await rollback(client, transactionStarted);
      transactionStarted = false;
      return res.status(400).json({
        message: "Payment record amount does not match the booking total",
      });
    }

    const updatedPaymentResult = await client.query(
      `
      UPDATE payments
      SET
        razorpay_payment_id = $1,
        status = 'paid',
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
        AND status = 'created'
      RETURNING *
      `,
      [razorpay_payment_id, payment.id]
    );

    if (updatedPaymentResult.rows.length !== 1) {
      await rollback(client, transactionStarted);
      transactionStarted = false;
      return res.status(409).json({
        message: "Payment order was already processed",
      });
    }

    const confirmedBookingResult = await client.query(
      `
      UPDATE bookings
      SET status = 'confirmed'
      WHERE id = $1
        AND user_id = $2
        AND status = 'pending'
      RETURNING *
      `,
      [bookingId, req.user.id]
    );

    if (confirmedBookingResult.rows.length !== 1) {
      await rollback(client, transactionStarted);
      transactionStarted = false;
      return res.status(409).json({
        message: "Booking is no longer awaiting payment",
      });
    }

    await client.query("COMMIT");
    transactionStarted = false;

    return res.json({
      message: "Payment verified successfully",
      payment: updatedPaymentResult.rows[0],
      booking: confirmedBookingResult.rows[0],
    });
  } catch (error) {
    await rollback(client, transactionStarted);
    console.error("Verify payment error:", error);

    return res.status(500).json({
      message: "Payment verification failed",
    });
  } finally {
    if (client) {
      client.release();
    }
  }
};

module.exports = {
  createPaymentOrder,
  verifyPayment,
};
