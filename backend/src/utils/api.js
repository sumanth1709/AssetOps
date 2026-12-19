function success(res, message, data = {}, status = 200) {
  return res.status(status).json({ success: true, message, data });
}

function paginated(res, message, data, pagination) {
  return res.status(200).json({ success: true, message, data, pagination });
}

module.exports = { success, paginated };
