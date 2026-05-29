/**
 * Yongyou NC HR MCP Server
 *
 * MCP server exposing Yongyou NC HR module capabilities as tools.
 * Connect via Stdio transport (used by Cowork / Claude Desktop).
 *
 * Usage:
 *   node src/index.js
 *
 * Environment:
 *   NC_BASE_URL   - Yongyou NC server URL (default: http://localhost:8080)
 *   NC_USERNAME   - Login username
 *   NC_PASSWORD   - Login password
 *   NC_SESSION_ID - Optional: reuse existing session
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { NcClient } from './nc-client.js';
import CONFIG from './config.js';

const ncClient = new NcClient();

const server = new McpServer(
  { name: CONFIG.server.name, version: CONFIG.server.version },
  { capabilities: { tools: {} } },
);

function wrap(fn) {
  return async (args, _extra) => {
    try {
      const result = await fn(args);
      return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
    } catch (err) {
      return {
        isError: true,
        content: [{ type: 'text', text: `Error: ${err.message}` }],
      };
    }
  };
}

// -- Tool: login --

server.tool(
  'nc_hr_login',
  'Authenticate with the Yongyou NC HR system. Call this first to establish a session.',
  { username: z.string().optional(), password: z.string().optional() },
  wrap(async ({ username, password }) => ncClient.login(username, password)),
);

// -- Tool: search_employees --

server.tool(
  'search_employees',
  'Search employee master data by keyword, department, or pagination.',
  {
    keyword: z.string().optional(),
    deptId: z.string().optional(),
    page: z.number().int().positive().optional().default(1),
    size: z.number().int().positive().max(100).optional().default(20),
  },
  wrap(async (args) => ncClient.searchEmployees(args)),
);

// -- Tool: get_employee_info --

server.tool(
  'get_employee_info',
  'Get full details for a single employee by ID or employee code.',
  { empId: z.string().optional(), empCode: z.string().optional() },
  wrap(async (args) => ncClient.getEmployeeInfo(args)),
);

// -- Tool: get_org_structure --

server.tool(
  'get_org_structure',
  'Query the organizational structure tree (departments and hierarchy).',
  {
    rootDeptId: z.string().optional(),
    includeChildren: z.boolean().optional().default(true),
  },
  wrap(async (args) => ncClient.getOrgStructure(args)),
);

// -- Tool: get_attendance_data --

server.tool(
  'get_attendance_data',
  'Query attendance records for an employee or department within a date range.',
  {
    empId: z.string().optional(),
    deptId: z.string().optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    page: z.number().int().positive().optional().default(1),
    size: z.number().int().positive().max(100).optional().default(31),
  },
  wrap(async (args) => ncClient.getAttendance(args)),
);

// -- Tool: get_compensation_data --

server.tool(
  'get_compensation_data',
  'Query compensation and salary data by period.',
  {
    empId: z.string().optional(),
    deptId: z.string().optional(),
    period: z.string().optional(),
    page: z.number().int().positive().optional().default(1),
    size: z.number().int().positive().max(100).optional().default(20),
  },
  wrap(async (args) => ncClient.getCompensation(args)),
);

// -- Tool: get_recruitment_status --

server.tool(
  'get_recruitment_status',
  'Query recruitment pipeline status and candidate progress.',
  {
    positionId: z.string().optional(),
    status: z.string().optional(),
    page: z.number().int().positive().optional().default(1),
    size: z.number().int().positive().max(100).optional().default(20),
  },
  wrap(async (args) => ncClient.getRecruitment(args)),
);

// -- Tool: submit_approval --

server.tool(
  'submit_approval',
  'Submit an HR business document into the NC workflow approval process.',
  {
    billType: z.string().describe('NC bill type, e.g. "hr01" for salary change'),
    billId: z.string().describe('Business document ID'),
    note: z.string().optional().default(''),
    approver: z.string().optional(),
  },
  wrap(async (args) => ncClient.submitApproval(args)),
);

// -- Tool: query_approval_status --

server.tool(
  'query_approval_status',
  'Check approval status of a previously submitted document.',
  { processId: z.string().optional(), billId: z.string().optional() },
  wrap(async (args) => ncClient.queryApprovalStatus(args)),
);

// -- Server lifecycle --

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error(CONFIG.server.name + ' v' + CONFIG.server.version + ' running over stdio');
  console.error('Target: ' + CONFIG.nc.baseUrl + CONFIG.nc.apiPrefix);
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
