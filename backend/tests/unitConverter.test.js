const { convertQuantity, calculateIngredientCost } = require('../src/utils/unitConverter');

describe('unitConverter tests', () => {
  test('converts weight units correctly', () => {
    // 500g to kg = 0.5kg
    expect(convertQuantity(500, 'gramo', 'kilogramo')).toBeCloseTo(0.5);
    // 1.5kg to g = 1500g
    expect(convertQuantity(1.5, 'kilogramo', 'gramo')).toBeCloseTo(1500);
  });

  test('converts volume units correctly', () => {
    // 250ml to litro = 0.25L
    expect(convertQuantity(250, 'mililitro', 'litro')).toBeCloseTo(0.25);
    // 2L to ml = 2000ml
    expect(convertQuantity(2, 'litro', 'mililitro')).toBeCloseTo(2000);
  });

  test('calculates ingredient cost accurately', () => {
    // If supply is $120/kg and recipe uses 250g, cost is $30.00
    const cost = calculateIngredientCost(250, 'gramo', 'kilogramo', 120);
    expect(cost).toBe(30);
  });
});
