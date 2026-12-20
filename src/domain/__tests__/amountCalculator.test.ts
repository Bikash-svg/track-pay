import {
  initialCalculatorState,
  pressCalculatorKey,
  calculatorValuePaise,
  calculatorResultPaise,
  calculatorExpression,
  acceptCalculatorResult,
  formatCalculatorMoney,
  calculatorStateFromPaise,
  type CalculatorState,
  type CalculatorKey,
} from '../amountCalculator';

function type(state: CalculatorState, keys: CalculatorKey[]): CalculatorState {
  return keys.reduce((current, key) => pressCalculatorKey(current, key), state);
}

function direct(keys: CalculatorKey[]): CalculatorState {
  return type(initialCalculatorState, keys);
}

describe('amountCalculator', () => {
  it('parses a direct amount into paise', () => {
    const state = direct(['1', '0', '0']);
    expect(calculatorValuePaise(state)).toBe(10000);
    expect(calculatorExpression(state)).toBeNull();
  });

  it('accepts decimals up to two places and ignores a third', () => {
    const state = direct(['1', '0', '.', '5', '5', '5']);
    expect(calculatorValuePaise(state)).toBe(1055);
    expect(state.entry).toBe('10.55');
  });

  it('shows a live addition result until the result pill accepts it', () => {
    const state = type(initialCalculatorState, ['1', '0', '0', '+', '2', '0']);
    expect(calculatorExpression(state)).toBe('₹100.00 + 20');
    expect(calculatorResultPaise(state)).toBe(12000);
    expect(calculatorValuePaise(state)).toBeNull();
    const accepted = acceptCalculatorResult(state);
    expect(calculatorExpression(accepted)).toBeNull();
    expect(accepted.entry).toBe('120.00');
    expect(calculatorValuePaise(accepted)).toBe(12000);
  });

  it('subtracts two amounts', () => {
    const state = type(initialCalculatorState, ['1', '0', '0', '-', '2', '0']);
    expect(calculatorExpression(state)).toBe('₹100.00 - 20');
    expect(calculatorResultPaise(state)).toBe(8000);
    expect(calculatorValuePaise(acceptCalculatorResult(state))).toBe(8000);
  });

  it('multiplies 20 x 1000 = 20000', () => {
    const state = type(initialCalculatorState, ['2', '0', 'x', '1', '0', '0', '0']);
    expect(calculatorExpression(state)).toBe('₹20.00 x 1000');
    expect(calculatorResultPaise(state)).toBe(2000000);
    expect(calculatorValuePaise(acceptCalculatorResult(state))).toBe(2000000);
  });

  it('multiplies 20 x 10 to ₹200 and accepts it from the result pill', () => {
    const state = type(initialCalculatorState, ['2', '0', 'x', '1', '0']);
    expect(calculatorExpression(state)).toBe('₹20.00 x 10');
    expect(formatCalculatorMoney(calculatorResultPaise(state)!)).toBe('₹200.00');
    const accepted = acceptCalculatorResult(state);
    expect(accepted.entry).toBe('200.00');
    expect(calculatorExpression(accepted)).toBeNull();
    expect(calculatorValuePaise(accepted)).toBe(20000);
  });

  it('divides two amounts', () => {
    const state = type(initialCalculatorState, ['1', '0', '0', '/', '4']);
    expect(calculatorExpression(state)).toBe('₹100.00 / 4');
    expect(calculatorResultPaise(state)).toBe(2500);
    expect(calculatorValuePaise(acceptCalculatorResult(state))).toBe(2500);
  });

  it('keeps decimal paise exact in calculations', () => {
    const add = type(initialCalculatorState, ['0', '.', '1', '+', '0', '.', '2']);
    expect(calculatorResultPaise(add)).toBe(30);
    const mul = type(initialCalculatorState, ['1', '0', '0', 'x', '1', '.', '5']);
    expect(calculatorResultPaise(mul)).toBe(15000);
    const div = type(initialCalculatorState, ['1', '0', '0', '/', '4']);
    expect(calculatorResultPaise(div)).toBe(2500);
  });

  it('rejects divide by zero', () => {
    const before = type(initialCalculatorState, ['1', '0', '0', '/', '0']);
    expect(calculatorResultPaise(before)).toBeNull();
    const after = pressCalculatorKey(before, '/');
    expect(after).toEqual(before);
    expect(acceptCalculatorResult(after)).toEqual(before);
    expect(calculatorValuePaise(after)).toBeNull();
  });

  it('rejects negative results', () => {
    const before = type(initialCalculatorState, ['2', '0', '-', '1', '0', '0']);
    expect(calculatorResultPaise(before)).toBeNull();
    const after = pressCalculatorKey(before, '-');
    expect(after).toEqual(before);
    expect(acceptCalculatorResult(after)).toEqual(before);
    expect(calculatorValuePaise(after)).toBeNull();
  });

  it('rejects results over the existing max amount', () => {
    const before = type(initialCalculatorState, [
      '9', '9', '9', '9', '9', '9', '9', 'x', '1', '0', '0',
    ]);
    expect(calculatorResultPaise(before)).toBeNull();
    const after = pressCalculatorKey(before, 'x');
    expect(after).toEqual(before);
    expect(calculatorValuePaise(after)).toBeNull();
  });

  it('rejects invalid input and direct values over the max', () => {
    const overMax = direct(['1', '0', '0', '0', '0', '0', '0', '0']);
    expect(calculatorValuePaise(overMax)).toBeNull();
    const dot = direct(['.']);
    expect(calculatorValuePaise(dot)).toBeNull();
    const zero = direct(['0']);
    expect(calculatorValuePaise(zero)).toBeNull();
  });

  it('backspace edits the current entry and walks back through the expression', () => {
    let state = direct(['1', '2', '3']);
    state = pressCalculatorKey(state, 'backspace');
    expect(state.entry).toBe('12');
    state = type(state, ['x', '2']);
    expect(state.entry).toBe('2');
    state = pressCalculatorKey(state, 'backspace');
    expect(state.entry).toBe('');
    expect(state.operator).toBe('x');
    state = pressCalculatorKey(state, 'backspace');
    expect(state.operator).toBeNull();
    expect(state.entry).toBe('12');
  });

  it('clears the calculator', () => {
    let state = type(initialCalculatorState, ['1', '0', '0', 'x', '2']);
    state = pressCalculatorKey(state, 'clear');
    expect(state).toEqual(initialCalculatorState);
    expect(calculatorValuePaise(state)).toBeNull();
  });

  it('pressing an operator after a result chains a new expression instead of accepting it', () => {
    const state = type(initialCalculatorState, ['1', '0', '0', 'x', '2']);
    expect(calculatorResultPaise(state)).toBe(20000);
    expect(calculatorValuePaise(state)).toBeNull();
    const chained = pressCalculatorKey(state, '+');
    expect(chained.left).toBe('200.00');
    expect(chained.operator).toBe('+');
    expect(chained.entry).toBe('');
    expect(calculatorExpression(chained)).toBe('₹200.00 +');
    expect(calculatorValuePaise(chained)).toBeNull();
    const withRight = type(chained, ['5', '0']);
    expect(calculatorResultPaise(withRight)).toBe(25000);
    expect(calculatorValuePaise(acceptCalculatorResult(withRight))).toBe(25000);
  });

  it('chains the selected operator from a live result', () => {
    const state = type(initialCalculatorState, ['2', '0', 'x', '1', '0']);
    expect(calculatorResultPaise(state)).toBe(20000);
    const chained = pressCalculatorKey(state, 'x');
    expect(chained.left).toBe('200.00');
    expect(chained.operator).toBe('x');
    expect(calculatorExpression(chained)).toBe('₹200.00 x');
    const next = type(chained, ['3']);
    expect(calculatorResultPaise(next)).toBe(60000);
    expect(calculatorValuePaise(acceptCalculatorResult(next))).toBe(60000);
  });

  it('formats money with two decimals and initialises from a preserved paise value', () => {
    expect(formatCalculatorMoney(10000)).toBe('₹100.00');
    expect(formatCalculatorMoney(2000000)).toBe('₹20000.00');
    expect(formatCalculatorMoney(20000)).toBe('₹200.00');
    const state = calculatorStateFromPaise(12050);
    expect(state.entry).toBe('120.50');
    expect(calculatorValuePaise(state)).toBe(12050);
  });
});
