import React from 'react';
import {
  WeightEstimate,
  estimateAmountHeading,
  estimateCalculationLines,
  estimateMinLotHintLines,
} from '../../lib/estimate';

export const EstimatePriceBreakdown: React.FC<{
  estimate: WeightEstimate;
  webQuote?: boolean;
  className?: string;
  totalClassName?: string;
  lineClassName?: string;
  hintClassName?: string;
}> = ({
  estimate,
  webQuote = true,
  className = '',
  totalClassName = 'font-bold text-base',
  lineClassName = 'text-sm',
  hintClassName = 'text-xs text-gray-600',
}) => (
  <div className={`space-y-1 ${className}`}>
    <p className={totalClassName}>
      {estimateAmountHeading(webQuote)}: {estimate.totalYen.toLocaleString()} 円
    </p>
    {estimateCalculationLines(estimate).map((line) => (
      <p key={line} className={lineClassName}>
        {line}
      </p>
    ))}
    {estimateMinLotHintLines(estimate).map((line) => (
      <p key={line} className={hintClassName}>
        {line}
      </p>
    ))}
  </div>
);