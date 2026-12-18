const DEPARTMENTS = ['Admin', 'Finance', 'HR', 'IT', 'Operations', 'Sales', 'Marketing', 'Other'];

const EXIT_TYPES = ['Resignation', 'Termination', 'End of Contract', 'Other'];

// Display order matters: the checklist is shown in exactly this order.
const CLEARANCE_ITEMS = [
  { key: 'handover', label: 'Handover' },
  { key: 'manager', label: 'Manager' },
  { key: 'it', label: 'IT' },
  { key: 'admin', label: 'Admin' },
  { key: 'finance', label: 'Finance' },
  { key: 'hr', label: 'HR' },
];

const STATUS = {
  NOT_STARTED: 'Not Started',
  IN_PROGRESS: 'In Progress',
  READY: 'Ready for Final Pay',
  CLOSED: 'Closed',
};

const STORAGE_KEY = 'dokitami.offboarding.v1';

if (typeof module !== 'undefined') {
  module.exports = { DEPARTMENTS, EXIT_TYPES, CLEARANCE_ITEMS, STATUS, STORAGE_KEY };
}
