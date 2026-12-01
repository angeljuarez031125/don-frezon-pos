/**
 * Utility for converting quantities and calculating costs between different measurement units.
 */

// Factors relative to a base unit
const WEIGHT_TO_GRAMS = {
  gramo: 1,
  g: 1,
  kilogramo: 1000,
  kg: 1000,
  miligramo: 0.001,
  mg: 0.001,
};

const VOLUME_TO_ML = {
  mililitro: 1,
  ml: 1,
  litro: 1000,
  l: 1000,
};

const COUNT_UNITS = ['pieza', 'unidad', 'bolsa', 'caja', 'paquete'];

/**
 * Normalizes unit string to standard lower-case format
 */
const normalizeUnit = (unit) => {
  if (!unit) return '';
  return unit.toString().trim().toLowerCase();
};

/**
 * Convert quantity from source unit to target unit.
 * @param {number} quantity - Quantity to convert
 * @param {string} fromUnit - Original unit
 * @param {string} toUnit - Target unit
 * @returns {number} Converted quantity
 */
const convertQuantity = (quantity, fromUnit, toUnit) => {
  const q = Number(quantity);
  if (isNaN(q) || q === 0) return 0;

  const from = normalizeUnit(fromUnit);
  const to = normalizeUnit(toUnit);

  if (from === to) return q;

  // Weight conversions
  if (WEIGHT_TO_GRAMS[from] && WEIGHT_TO_GRAMS[to]) {
    const inGrams = q * WEIGHT_TO_GRAMS[from];
    return inGrams / WEIGHT_TO_GRAMS[to];
  }

  // Volume conversions
  if (VOLUME_TO_ML[from] && VOLUME_TO_ML[to]) {
    const inMl = q * VOLUME_TO_ML[from];
    return inMl / VOLUME_TO_ML[to];
  }

  // Count units (if both are count units, 1 to 1 unless specified)
  if (COUNT_UNITS.includes(from) && COUNT_UNITS.includes(to)) {
    return q;
  }

  // Fallback: incompatible units, return original quantity
  return q;
};

/**
 * Calculate cost of a specified quantity in a recipe given the supply unit cost.
 * @param {number} recipeQuantity - Quantity used in recipe
 * @param {string} recipeUnit - Unit used in recipe (e.g. 'gramo')
 * @param {string} supplyUnit - Storage unit of supply (e.g. 'kilogramo')
 * @param {number} supplyUnitCost - Cost per storage unit of supply ($ / kg)
 * @returns {number} Estimated cost
 */
const calculateIngredientCost = (recipeQuantity, recipeUnit, supplyUnit, supplyUnitCost) => {
  const cost = Number(supplyUnitCost) || 0;
  if (cost === 0) return 0;

  // Convert recipe quantity to supply storage unit quantity
  const qtyInSupplyUnit = convertQuantity(recipeQuantity, recipeUnit, supplyUnit);
  return Number((qtyInSupplyUnit * cost).toFixed(4));
};

module.exports = {
  convertQuantity,
  calculateIngredientCost,
  normalizeUnit,
};
