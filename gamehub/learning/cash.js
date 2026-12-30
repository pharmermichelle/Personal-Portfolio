import { register } from "./catalog.js";
register(
  "cash-register-rush",
  "Cash Register Rush",
  "Scan baskets, apply coupons and count out change.",
  [
    [
      "Basket totals",
      "Pack the exact cost using the register buttons. All prices are US dollars, no tax.",
      "Add cents first. Every 100 cents becomes a dollar.",
    ],
    [
      "Change",
      "The customer pays with a bill. Return the difference.",
      "Count up from the price to the amount paid.",
    ],
    [
      "Discounts",
      "Apply the coupon to the entire basket before returning change.",
      "25% off removes one quarter. 50% off halves the cost.",
    ],
  ],
  ({ i, board, $, feedback, finish }) => {
    const orders = [
      [
        [125, 50, 0, 0],
        [210, 45, 0, 0],
      ],
      [
        [240, 35, 500, 0],
        [125, 65, 200, 0],
      ],
      [
        [300, 100, 500, 25],
        [250, 100, 200, 50],
      ],
    ][i];
    let order = 0,
      sum = 0;
    const money = (n) => "$" + (n / 100).toFixed(2);
    function draw() {
      const [book, pen, bill, percent] = orders[order],
        total = book + pen,
        discount = (total * percent) / 100,
        due = total - discount,
        target = i ? bill - due : due;
      board.innerHTML =
        '<div class="stage receipt">Book ' +
        money(book) +
        " + pen " +
        money(pen) +
        "<p>Coupon " +
        percent +
        "% off</p>" +
        (i ? "Paid " + money(bill) : "Exact payment") +
        '<output id="amount"></output></div><div class="row"></div><p><button id="clear">Clear drawer</button> <button id="pay">Checkout</button></p>';
      function display() {
        $("amount").textContent = (i ? "Change " : "Payment ") + money(sum);
      }
      display();
      for (const cents of [100, 25, 10, 5, 1]) {
        const b = document.createElement("button");
        b.textContent = money(cents);
        b.onclick = () => {
          sum += cents;
          display();
        };
        board.querySelector(".row").append(b);
      }
      $("clear").onclick = () => {
        sum = 0;
        display();
      };
      $("pay").onclick = () => {
        const explanation =
          money(total) +
          " − " +
          money(discount) +
          " coupon = " +
          money(due) +
          " due. ";
        if (sum !== target)
          return feedback(
            explanation +
              (sum > target
                ? "Too much. Clear and retry."
                : "Add " + money(target - sum) + " more."),
          );
        if (++order === orders.length) {
          board.textContent = "Register balanced! " + explanation;
          return finish();
        }
        sum = 0;
        draw();
        feedback("Balanced! Serve the next customer.");
        board.querySelector("button").focus();
      };
    }
    draw();
  },
);
