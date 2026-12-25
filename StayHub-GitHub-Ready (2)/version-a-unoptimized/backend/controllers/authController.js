const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { User } = require("../models");
const { fail } = require("../utils/http");
const credentials = body => {
  const username = String(body?.username || "").trim();
  const password = String(body?.password || "");
  if (username.length < 3 || username.length > 30 || password.length < 6)
    throw fail(400, "Username must be 3–30 characters and password at least 6 characters");
  return { username, password };
};
const makeSession = user => ({ id: user.id, username: user.username, role: user.role,
  token: jwt.sign({ id: user.id, username: user.username, role: user.role }, process.env.JWT_SECRET, { expiresIn: "7d" }) });
exports.register = async (req, res) => {
  const { username, password } = credentials(req.body);
  if (await User.exists({ username })) throw fail(409, "Username is already taken");
  const user = await User.create({ username, password: await bcrypt.hash(password, 12) }).catch(error => {
    if (error.code === 11000) throw fail(409, "Username is already taken"); throw error;
  });
  res.status(201).json(makeSession(user));
};
exports.login = async (req, res) => {
  const { username, password } = credentials(req.body);
  const user = await User.findOne({ username });
  if (!user || !(await bcrypt.compare(password, user.password))) throw fail(401, "Incorrect username or password");
  res.json(makeSession(user));
};
exports.me = async (req, res) => {
  const user = await User.findById(req.user.id).select("username role createdAt").lean();
  if (!user) throw fail(401, "Account no longer exists");
  res.json(user);
};
