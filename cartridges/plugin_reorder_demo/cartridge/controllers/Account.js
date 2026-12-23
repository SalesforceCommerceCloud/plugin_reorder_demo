'use strict';

var server = require('server');
server.extend(module.superModule);

var csrfProtection = require('*/cartridge/scripts/middleware/csrf');
var userLoggedIn = require('*/cartridge/scripts/middleware/userLoggedIn');

/**
 * Account-Reorder places a new order and charges the shopper's saved payment method off-session, so it
 * must be a state-changing POST protected by a CSRF token and restricted to a logged-in shopper.
 */
server.post(
    'Reorder',
    server.middleware.https,
    csrfProtection.validateRequest,
    userLoggedIn.validateLoggedIn,
    function (req, res, next) {
        var URLUtils = require('dw/web/URLUtils');
        var offSessionOrders = require('~/cartridge/scripts/offSessionOrders');
        var paymentHelpers = require('*/cartridge/scripts/helpers/paymentHelpers');
        var Order = require('dw/order/Order');

        var orderHistory = req.currentCustomer.raw.getOrderHistory();
        var orders = orderHistory.getOrders(
            'status!={0}',
            'creationDate desc',
            Order.ORDER_STATUS_REPLACED
        );

        var prevOrder;
        while (orders.hasNext()) {
            var curr = orders.next();
            if (curr.currentOrderNo === req.form.orderID) {
                prevOrder = curr;
                break;
            }
        }
        if (!prevOrder) {
            res.redirect(URLUtils.https('Order-History'));
            return next();
        }

        var paymentIntent = paymentHelpers.getPaymentIntent(prevOrder);
        var paymentMethod = paymentIntent.paymentMethod;

        var order = offSessionOrders.reorder(req.currentCustomer.raw, prevOrder, paymentMethod);
        if (!order) {
            // Payment could not be validated; the order was failed and nothing was placed
            res.redirect(URLUtils.https('Order-Details', 'orderID', prevOrder.orderNo, 'reorderError', 'payment'));
        } else {
            res.redirect(URLUtils.url('Order-Details', 'orderID', order.orderNo));
        }

        next();
    }
);

module.exports = server.exports();
