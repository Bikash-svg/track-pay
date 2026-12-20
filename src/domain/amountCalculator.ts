// Pure amount calculator for the Add payment keypad.
//
// No React, no platform imports, no Date.now(). All money values are integer
// paise (D10). The right operand is a plain number with at most two decimal
// places: for + and - it is read as rupees (paise), for x and / it scales the
// left amount (e.g. ₹100.00 x 2 = ₹200.00). Results must stay within the
// existing amount rules in paymentForm.ts.

import { parseAmount, formatPaise } from './amount';
import { MAX_AMOUNT_PAISE } from './paymentForm';

export type CalculatorOperator = '+' | '-' | 'x' | '/';
export type CalculatorKey =
  | '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9'
  | '.' | '+' | '-' | 'x' | '/' | 'backspace' | 'clear';

export interface CalculatorState {
  readonly left: string | null;
  readonly operator: CalculatorOperator | null;
  readonly entry: string;
  readonly resultPaise: number | null;
}

export const initialCalculatorState: CalculatorState = {
  left: null,
  operator: null,
  entry: '',
  resultPaise: null,
};

const OPERATORS: readonly CalculatorOperator[] = ['+', '-', 'x', '/'];

function isOperator(key: string): key is CalculatorOperator {
  return (OPERATORS as readonly string[]).includes(key);
}

function isDigit(key: string): boolean {
  return key.length === 1 && key >= '0' && key <= '9';
}

// Parses an unsigned decimal string (up to 2 decimal places) into hundredths.
// Used for the right operand of an expression. Returns null on invalid input.
function parseHundredths(raw: string): number | null {
  if (raw === '') return null;
  const match = /^(\d*)(?:\.(\d{0,2}))?$/.exec(raw);
  if (!match) return null;
  const intPart = match[1] ?? '';
  const fracPart = match[2] ?? '';
  if (intPart === '' && fracPart === '') return null;
  const intValue = intPart === '' ? 0 : Number(intPart);
  const fracTwo = (fracPart + '00').slice(0, 2);
  const value = intValue * 100 + Number(fracTwo);
  return Number.isSafeInteger(value) ? value : null;
}

function evaluate(
  leftRaw: string | null,
  operator: CalculatorOperator | null,
  rightRaw: string,
): number | null {
  if (leftRaw === null || operator === null) return null;
  const left = parseAmount(leftRaw);
  if (!('paise' in left)) return null;
  const rightHundredths = parseHundredths(rightRaw);
  if (rightHundredths === null) return null;

  let result: number;
  if (operator === '+') {
    result = left.paise + rightHundredths;
  } else if (operator === '-') {
    result = left.paise - rightHundredths;
  } else if (operator === 'x') {
    if (rightHundredths === 0) return null;
    if (left.paise > Math.floor(Number.MAX_SAFE_INTEGER / rightHundredths)) {
      return null;
    }
    result = Math.round((left.paise * rightHundredths) / 100);
  } else {
    if (rightHundredths === 0) return null;
    result = Math.round((left.paise * 100) / rightHundredths);
  }

  if (!Number.isSafeInteger(result)) return null;
  if (result <= 0 || result > MAX_AMOUNT_PAISE) return null;
  return result;
}

function withEntry(state: CalculatorState, nextEntry: string): CalculatorState {
  return { ...state, entry: nextEntry, resultPaise: null };
}

function appendDigit(state: CalculatorState, digit: string): CalculatorState {
  if (state.resultPaise !== null) {
    return { left: null, operator: null, entry: digit, resultPaise: null };
  }
  const current = state.entry;
  if (current === '0') return withEntry(state, digit);
  const dot = current.indexOf('.');
  if (dot !== -1) {
    const decimals = current.length - dot - 1;
    if (decimals >= 2) return state;
    return withEntry(state, current + digit);
  }
  if (current.replace('.', '').length >= 12) return state;
  return withEntry(state, current + digit);
}

function appendDecimal(state: CalculatorState): CalculatorState {
  if (state.resultPaise !== null) {
    return { left: null, operator: null, entry: '0.', resultPaise: null };
  }
  if (state.entry.includes('.')) return state;
  if (state.entry === '') return withEntry(state, '0.');
  return withEntry(state, state.entry + '.');
}

function pressOperator(
  state: CalculatorState,
  operator: CalculatorOperator,
): CalculatorState {
  if (state.operator !== null) {
    if (state.entry === '' && state.resultPaise === null) {
      return { ...state, operator };
    }
    const result = calculatorResultPaise(state);
    if (result === null) return state;
    // Operators chain from the live result; they never accept it as the amount.
    return {
      left: formatPaise(result),
      operator,
      entry: '',
      resultPaise: null,
    };
  }

  if (state.entry === '') return state;
  const left = parseAmount(state.entry);
  if (!('paise' in left)) return state;
  return {
    left: state.entry,
    operator,
    entry: '',
    resultPaise: null,
  };
}

function backspace(state: CalculatorState): CalculatorState {
  if (state.resultPaise !== null) {
    if (state.entry === '') {
      return { ...state, resultPaise: null };
    }
    return {
      ...state,
      entry: state.entry.slice(0, -1),
      resultPaise: null,
    };
  }
  if (state.operator !== null && state.entry === '') {
    return {
      left: null,
      operator: null,
      entry: state.left ?? '',
      resultPaise: null,
    };
  }
  if (state.entry === '') return state;
  return withEntry(state, state.entry.slice(0, -1));
}

export function pressCalculatorKey(
  state: CalculatorState,
  key: CalculatorKey,
): CalculatorState {
  if (key === 'clear') return initialCalculatorState;
  if (key === 'backspace') return backspace(state);
  if (key === '.') return appendDecimal(state);
  if (isDigit(key)) return appendDigit(state, key);
  if (isOperator(key)) return pressOperator(state, key);
  return state;
}

// The live result of an expression, shown in the yellow result pill. It is
// not the accepted amount until the user taps the result pill.
export function calculatorResultPaise(state: CalculatorState): number | null {
  if (state.resultPaise !== null) return state.resultPaise;
  if (state.operator === null || state.left === null || state.entry === '') {
    return null;
  }
  return evaluate(state.left, state.operator, state.entry);
}

// Tapping the result pill accepts the computed value as a plain amount and
// clears the expression so Page 1 is ready for add.
export function acceptCalculatorResult(state: CalculatorState): CalculatorState {
  const result = calculatorResultPaise(state);
  if (result === null) return state;
  return calculatorStateFromPaise(result);
}

export function calculatorValuePaise(state: CalculatorState): number | null {
  if (state.resultPaise !== null) return state.resultPaise;
  if (state.operator !== null) return null;
  if (state.entry === '') return null;
  const parsed = parseAmount(state.entry);
  return 'paise' in parsed ? parsed.paise : null;
}

export function calculatorExpression(state: CalculatorState): string | null {
  if (state.left === null || state.operator === null) return null;
  const left = parseAmount(state.left);
  if (!('paise' in left)) return null;
  const base = `${formatCalculatorMoney(left.paise)} ${state.operator}`;
  return state.entry === '' ? base : `${base} ${state.entry}`;
}

export function formatCalculatorMoney(paise: number): string {
  return `\u20b9${formatPaise(paise)}`;
}

export function calculatorStateFromPaise(paise: number | null): CalculatorState {
  if (paise === null || paise <= 0 || paise > MAX_AMOUNT_PAISE) {
    return initialCalculatorState;
  }
  return {
    left: null,
    operator: null,
    entry: formatPaise(paise),
    resultPaise: null,
  };
}
