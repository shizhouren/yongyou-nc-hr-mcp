/**
 * Yongyou NC REST API Client
 *
 * Wraps the Yongyou NC (NC Cloud / NC6+) HTTP API for HR module operations.
 *
 * Authentication flow:
 *   1. POST /nccloud/login with username+password -> returns JSESSIONID cookie
 *   2. All subsequent requests include the JSESSIONID
 *
 * Override NC_BASE_URL, NC_USERNAME, NC_PASSWORD, or NC_SESSION_ID
 * via environment variables to connect to your real server.
 */

import CONFIG from './config.js';

export class NcClient {
  constructor() {
    this._baseUrl = CONFIG.nc.baseUrl.replace(/\/+$/, '');
    this._prefix = CONFIG.nc.apiPrefix;
    this._timeout = CONFIG.nc.timeout;
    this._sessionId = CONFIG.auth.sessionId || null;
    this._username = CONFIG.auth.username;
    this._password = CONFIG.auth.password;
  }

  _url(path) {
    return `${this._baseUrl}${this._prefix}${path}`;
  }

  _headers(extra = {}) {
    const h = { 'Content-Type': 'application/json', 'Accept': 'application/json', ...extra };
    if (this._sessionId) {
      h['Cookie'] = `JSESSIONID=${this._sessionId}`;
    }
    return h;
  }

  async _fetch(method, path, body = undefined) {
    const opts = {
      method,
      headers: this._headers(),
      signal: AbortSignal.timeout(this._timeout),
    };
    if (body !== undefined) opts.body = JSON.stringify(body);

    let res;
    try {
      res = await fetch(this._url(path), opts);
    } catch (err) {
      throw new NcApiError(-1, `Network error: ${err.message}`);
    }

    const setCookie = res.headers.get('set-cookie');
    if (setCookie) {
      const m = setCookie.match(/JSESSIONID=([^;]+)/);
      if (m) this._sessionId = m[1];
    }

    let data;
    const text = await res.text();
    try { data = JSON.parse(text); } catch { data = { raw: text }; }

    if (!res.ok) {
      throw new NcApiError(res.status, data?.message || data?.msg || `HTTP ${res.status}`, data);
    }
    return data;
  }

  // -- Auth --

  async login(username, password) {
    const body = { username: username || this._username, password: password || this._password };
    const data = await this._fetch('POST', CONFIG.endpoints.login, body);

    if (data?.data?.sessionId) this._sessionId = data.data.sessionId;
    if (data?.sessionId) this._sessionId = data.sessionId;

    return { success: true, sessionId: this._sessionId, user: data?.data?.user || data?.user || null };
  }

  // -- Employee --

  async searchEmployees({ keyword, deptId, page = 1, size = 20 } = {}) {
    return this._fetch('POST', CONFIG.endpoints.employeeQuery, { keyword, deptId, page, size });
  }

  async getEmployeeInfo({ empId, empCode } = {}) {
    return this._fetch('POST', CONFIG.endpoints.employeeDetail, { id: empId, code: empCode });
  }

  // -- Organization --

  async getOrgStructure({ rootDeptId, includeChildren = true } = {}) {
    return this._fetch('POST', CONFIG.endpoints.orgQuery, { deptId: rootDeptId, includeChildren });
  }

  // -- Attendance --

  async getAttendance({ empId, deptId, startDate, endDate, page = 1, size = 31 } = {}) {
    return this._fetch('POST', CONFIG.endpoints.attendanceQuery, { empId, deptId, startDate, endDate, page, size });
  }

  // -- Compensation --

  async getCompensation({ empId, deptId, period, page = 1, size = 20 } = {}) {
    return this._fetch('POST', CONFIG.endpoints.compensationQuery, { empId, deptId, period, page, size });
  }

  // -- Recruitment --

  async getRecruitment({ positionId, status, page = 1, size = 20 } = {}) {
    return this._fetch('POST', CONFIG.endpoints.recruitmentQuery, { positionId, status, page, size });
  }

  // -- Workflow / Approval --

  async submitApproval({ billType, billId, note = '', approver } = {}) {
    return this._fetch('POST', CONFIG.endpoints.approvalSubmit, { billType, billId, note, approver });
  }

  async queryApprovalStatus({ processId, billId } = {}) {
    return this._fetch('POST', CONFIG.endpoints.approvalQuery, { processId, billId });
  }
}

export class NcApiError extends Error {
  constructor(status, message, body) {
    super(`[NC API ${status}] ${message}`);
    this.name = 'NcApiError';
    this.status = status;
    this.body = body;
  }
}
