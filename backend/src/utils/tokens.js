const jwt = require('jsonwebtoken');

function signToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '1d',
    },
  );
}

function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  };
}

function setAuthCookie(res, token) {
  const expiresAt = jwt.decode(token).exp * 1000;
  res.cookie('assetops_token', token, {
    ...cookieOptions(),
    expires: new Date(expiresAt),
  });
}

module.exports = { signToken, setAuthCookie, cookieOptions };
