// neighbors.js — five named night-market neighbours with a story each and
// a standing order. Deliver the harvest they ask for to earn coins and
// reputation; reputation unlocks the Harvest Festival.

const NEIGHBOR_LIST = [
  { id: 'mei',   name: 'Mei',        stall: 'Noodle cart',  story: 'Needs fresh tomatoes for her midnight noodle soup.', crop: 'tomato', qty: 3, coins: 24, rep: 3, deadline: 10 },
  { id: 'rose',  name: 'Grandma Rose', stall: 'Flower stall', story: 'Wants lavender to weave into her evening bouquets.', crop: 'lavender', qty: 2, coins: 30, rep: 3, deadline: 14 },
  { id: 'bao',   name: 'Uncle Bao',  stall: 'Dumpling house', story: 'His dumplings sing with sweet garden carrots.', crop: 'carrot', qty: 3, coins: 20, rep: 2, deadline: 8 },
  { id: 'lin',   name: 'Auntie Lin', stall: 'Tea house',     story: 'Brews mint tea for the market crowd after dusk.', crop: 'mint', qty: 2, coins: 14, rep: 2, deadline: 7 },
  { id: 'jun',   name: 'Little Jun', stall: 'Jam stand',     story: 'Saving strawberries to make his first jam jar.', crop: 'strawberry', qty: 3, coins: 32, rep: 4, deadline: 12 },
];

function newNeighborOrders() {
  return NEIGHBOR_LIST.map((n) => ({ ...n, done: false, missed: false }));
}

function orderCanDeliver(order, harvest) {
  return !order.done && (harvest[order.crop] || 0) >= order.qty;
}

// Delivering consumes the harvest and pays coins + reputation.
function deliverOrder(order, harvest) {
  if (!orderCanDeliver(order, harvest)) return null;
  harvest[order.crop] -= order.qty;
  order.done = true;
  return { coins: order.coins, rep: order.rep };
}

function ordersDoneCount(orders) {
  return orders.filter((o) => o.done).length;
}
