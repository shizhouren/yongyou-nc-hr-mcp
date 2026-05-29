/**
 * Yongyou NC HR MCP Connector - Configuration
 *
 * All config comes from environment variables with sensible defaults
 * for development/testing against the Yongyou NC REST API.
 */

const CONFIG = {
  nc: {
    baseUrl: process.env.NC_BASE_URL || 'http://localhost:8080',
    apiPrefix: process.env.NC_API_PREFIX || '/nccloud',
    timeout: parseInt(process.env.NC_TIMEOUT || '30000', 10),
  },

  auth: {
    username: process.env.NC_USERNAME || '',
    password: process.env.NC_PASSWORD || '',
    sessionId: process.env.NC_SESSION_ID || '',
  },

  endpoints: {
    login: process.env.NC_ENDPOINT_LOGIN || '/nccloud/login',
    employeeQuery: process.env.NC_ENDPOINT_EMP_QUERY || '/nccloud/hr/employee/query',
    employeeDetail: process.env.NC_ENDPOINT_EMP_DETAIL || '/nccloud/hr/employee/detail',
    orgQuery: process.env.NC_ENDPOINT_ORG_QUERY || '/nccloud/hr/org/query',
    attendanceQuery: process.env.NC_ENDPOINT_ATTENDANCE || '/nccloud/hr/attendance/query',
    compensationQuery: process.env.NC_ENDPOINT_COMPENSATION || '/nccloud/hr/compensation/query',
    recruitmentQuery: process.env.NC_ENDPOINT_RECRUITMENT || '/nccloud/hr/recruitment/query',
    approvalSubmit: process.env.NC_ENDPOINT_APPROVAL_SUBMIT || '/nccloud/workflow/submit',
    approvalQuery: process.env.NC_ENDPOINT_APPROVAL_QUERY || '/nccloud/workflow/query',
  },

  server: {
    name: 'yongyou-nc-hr-mcp',
    version: '1.0.0',
  },
};

export default CONFIG;
