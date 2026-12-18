const userService = require('../services/user.service');

function forwardAsyncErrors(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res)).catch(next);
  };
}

const getUsers = forwardAsyncErrors(async (req, res) => {
  const users = await userService.getAllUsers({
    role: req.query.role,
    isActive: req.query.isActive,
    search: req.query.search
  });
  return res.status(200).json({ success: true, count: users.length, users });
});

const getUser = forwardAsyncErrors(async (req, res) => {
  const user = await userService.getUserById(req.params.id);
  return res.status(200).json({ success: true, user });
});

const createUser = forwardAsyncErrors(async (req, res) => {
  const user = await userService.createUser(req.body);
  return res.status(201).json({ success: true, user });
});

const updateUser = forwardAsyncErrors(async (req, res) => {
  const user = await userService.updateUser(req.params.id, req.body);
  return res.status(200).json({ success: true, user });
});

const toggleUserStatus = forwardAsyncErrors(async (req, res) => {
  const user = await userService.updateUserStatus(
    req.params.id,
    req.body.isActive,
    req.user._id
  );
  return res.status(200).json({ success: true, user });
});

const updateMyOnboarding = forwardAsyncErrors(async (req, res) => {
  const user = await userService.updateMyOnboarding(req.user._id, req.body);
  return res.status(200).json({ success: true, user });
});

module.exports = {
  getUsers,
  getUser,
  createUser,
  updateUser,
  toggleUserStatus,
  updateMyOnboarding
};
