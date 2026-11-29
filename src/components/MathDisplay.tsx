import React from 'react';
import { Fraction, absFrac, frac } from '../utils/math';

interface FractionViewProps {
  value: Fraction;
  unsimplified?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  showPlus?: boolean;
}

export const FractionView: React.FC<FractionViewProps> = ({
  value,
  unsimplified = false,
  size = 'md',
  className = '',
  showPlus = false,
}) => {
  const f = unsimplified ? value : frac(value.num, value.den);
  const isNeg = f.num < 0;
  const absNum = Math.abs(f.num);

  const sizeMap = {
    sm: { text: 'text-xs', whole: 'text-sm', pad: 'px-0.5' },
    md: { text: 'text-sm', whole: 'text-base', pad: 'px-1' },
    lg: { text: 'text-base', whole: 'text-xl', pad: 'px-1.5' },
  }[size];

  const signStr = isNeg ? '−' : showPlus && f.num > 0 ? '+' : '';

  if (f.den === 1) {
    return (
      <span className={`inline-flex items-center font-mono tabular-nums font-medium ${sizeMap.whole} ${className}`}>
        {signStr}
        {absNum}
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center font-mono tabular-nums font-medium align-middle ${className}`}>
      {signStr && <span className={`mr-0.5 ${sizeMap.whole}`}>{signStr}</span>}
      <span className="inline-flex flex-col items-center leading-none">
        <span className={`${sizeMap.text} ${sizeMap.pad} pb-0.5 border-b border-current`}>{absNum}</span>
        <span className={`${sizeMap.text} ${sizeMap.pad} pt-0.5`}>{f.den}</span>
      </span>
    </span>
  );
};

interface LinearSideViewProps {
  xCoeff: Fraction;
  constant: Fraction;
  size?: 'sm' | 'md' | 'lg';
}

export const LinearSideView: React.FC<LinearSideViewProps> = ({ xCoeff, constant, size = 'md' }) => {
  const sx = frac(xCoeff.num, xCoeff.den);
  const sc = frac(constant.num, constant.den);

  if (sx.num === 0 && sc.num === 0) {
    return <span className="font-mono tabular-nums font-semibold">0</span>;
  }

  const varTextSize = size === 'lg' ? 'text-xl' : size === 'sm' ? 'text-sm' : 'text-base';

  return (
    <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
      {sx.num !== 0 && (
        <span className="inline-flex items-center gap-0.5 text-sky-800">
          {sx.num === 1 && sx.den === 1 ? null : sx.num === -1 && sx.den === 1 ? (
            <span className={varTextSize}>−</span>
          ) : (
            <FractionView value={sx} size={size} />
          )}
          <span className={`italic font-serif font-semibold ${varTextSize}`}>x</span>
        </span>
      )}

      {sc.num !== 0 && (
        <>
          {sx.num !== 0 ? (
            <span className="text-slate-500 font-semibold">{sc.num < 0 ? '−' : '+'}</span>
          ) : sc.num < 0 ? (
            <span className="text-rose-700 font-semibold">−</span>
          ) : null}
          <FractionView
            value={absFrac(sc)}
            size={size}
            className={sc.num < 0 ? 'text-rose-700' : 'text-slate-800'}
          />
        </>
      )}
    </span>
  );
};
