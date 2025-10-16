const sendConfirmationEmail = async (order) => {
  await new Promise(resolve => setTimeout(resolve, 1000));
  console.log(`Email sent for order ${order._id} to user ${order.user}`);
};

module.exports = { sendConfirmationEmail };
