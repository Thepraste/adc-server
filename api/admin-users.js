import { handleAdminUsersRequest } from '../server/adminUsersHandler.js';

export default async function handler(req, res) {
  return handleAdminUsersRequest(req, res);
}
