// server/utils/onlineStatus.js
let onlineUsersMap = null;

const setOnlineUsersMap = (map) => {
  onlineUsersMap = map;
};

const getOnlineUsersMap = () => {
  return onlineUsersMap;
};

module.exports = {
  setOnlineUsersMap,
  getOnlineUsersMap
};