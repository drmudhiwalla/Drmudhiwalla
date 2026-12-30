/* Employee records, shared by the verification page and the QR generator.
   The records live in data/employees.json.                              */
(function () {
  'use strict';

  var DATA_URL = 'data/employees.json';
  // designation, joiningDate, status and leavingDate are optional
  var REQUIRED = ['id', 'employeeId', 'name'];
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];

  function text(value) {
    return value === undefined || value === null ? '' : String(value).trim();
  }

  // no-store: a change in status must show up on the very next scan
  function load() {
    return fetch(DATA_URL, { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('Could not load ' + DATA_URL + ' (HTTP ' + res.status + ')');
        return res.json();
      })
      .then(function (list) {
        if (!Array.isArray(list)) throw new Error(DATA_URL + ' must be a list: [ { ... }, { ... } ]');
        return list.filter(function (item) { return item && typeof item === 'object'; });
      });
  }

  // 'active', 'former' or 'invalid'. A typo must never show someone as currently employed.
  function statusOf(emp) {
    var status = text(emp.status).toLowerCase() || 'active';
    return status === 'active' || status === 'former' ? status : 'invalid';
  }

  function isComplete(emp) {
    return REQUIRED.every(function (key) { return text(emp[key]) !== ''; });
  }

  // "2026-03-05" -> "5 March 2026". Built by hand so no time zone can shift the day.
  // Returns '' when the value is not a real YYYY-MM-DD date.
  function formatDate(value) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text(value));
    if (!m) return '';
    var year = +m[1], month = +m[2], day = +m[3];
    var check = new Date(Date.UTC(year, month - 1, day));
    if (check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return '';
    return day + ' ' + MONTHS[month - 1] + ' ' + year;
  }

  // Typing mistakes worth telling the person who edits the JSON about.
  function findProblems(list) {
    var problems = [];
    var seenId = {};
    var seenEmployeeId = {};

    list.forEach(function (emp, index) {
      var label = text(emp.employeeId) || text(emp.name) || 'Entry ' + (index + 1);

      REQUIRED.forEach(function (key) {
        if (!text(emp[key])) problems.push(label + ': "' + key + '" is missing.');
      });
      if (statusOf(emp) === 'invalid') {
        problems.push(label + ': "status" must be "active" or "former".');
      }
      ['joiningDate', 'leavingDate'].forEach(function (key) {
        if (text(emp[key]) && !formatDate(emp[key])) {
          problems.push(label + ': "' + key + '" must be a real date written as YYYY-MM-DD.');
        }
      });

      var id = text(emp.id);
      if (id) {
        if (seenId[id]) problems.push(label + ': "id" is already used by another employee.');
        seenId[id] = true;
      }
      var employeeId = text(emp.employeeId).toLowerCase();
      if (employeeId) {
        if (seenEmployeeId[employeeId]) problems.push(label + ': "employeeId" is used twice.');
        seenEmployeeId[employeeId] = true;
      }
    });

    return problems;
  }

  window.EmployeeData = {
    load: load,
    text: text,
    statusOf: statusOf,
    isComplete: isComplete,
    formatDate: formatDate,
    findProblems: findProblems
  };
})();
