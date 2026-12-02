// 按付款日期汇总已核对的个人净支出，金额单位为分。
const tripExpenseCategories = [
  '交通',
  '住宿',
  '餐饮和酒馆',
  '补给和小额消费',
  '徒步服务',
  '客栈消费',
];

// 每列依次对应上面的分类。机票按出发日计，虎跳峡拼车按 AA 后的金额计。
const tripExpenseDays = {
  7:  [54700,    0,     0,     0,     0,    0],
  8:  [26450, 7231, 18120,  3742,     0,    0],
  9:  [  480,    0, 20460,  9415,     0,    0],
  10: [ 8400, 5668,  1600,     0, 20000,    0],
  11: [    0, 4600,  5900,  1900,     0, 2300],
  12: [    0, 4300,  2133,  1552,     0,    0],
  13: [ 7000, 6500,  1400, 13275,     0,    0],
  14: [40000, 4200,  2300,     0,     0,    0],
  15: [    0, 5400,     0,     0,     0,    0],
  16: [ 8180, 3800, 14549,   950,     0,    0],
  17: [24100,    0,     0,     0,     0,    0],
  18: [  500,    0,     0,     0,     0,    0],
};

const sumTripExpenses = (amounts) => amounts.reduce((sum, amount) => sum + amount, 0);
const tripExpenseTotals = tripExpenseCategories.map((_, index) =>
  sumTripExpenses(Object.values(tripExpenseDays).map((amounts) => amounts[index])),
);
const tripExpenseTotal = sumTripExpenses(tripExpenseTotals);
const formatTripExpense = (cents) => (cents / 100).toLocaleString('zh-CN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
