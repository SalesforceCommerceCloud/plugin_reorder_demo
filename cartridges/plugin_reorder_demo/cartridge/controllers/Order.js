'use strict';

var server = require('server');
server.extend(module.superModule);

var csrfProtection = require('*/cartridge/scripts/middleware/csrf');

// The order history and order details pages render the Reorder form, which needs a CSRF token in the pdict.
server.prepend('History', csrfProtection.generateToken);
server.prepend('Details', csrfProtection.generateToken);

module.exports = server.exports();
