'use client'

import { useState } from 'react'
import { CalendarDays, CirclePlus, LockKeyhole, Wallet } from 'lucide-react'
import { Sheet } from '@/components/ui/sheet'
import {
  emiEstimate,
  financeOptions,
  loanTermsFor,
  priceLabel,
  rupees,
  type HomeSummary,
} from '@/lib/presentation'
import styles from './finance-options.module.css'

type Choice = { downPaymentPercent: number; loanYears: number }

function monthlyAmount(value: number) {
  return '₹' + value.toLocaleString('en-IN')
}

export function EmiIllustration({ property }: { property: HomeSummary }) {
  const [open, setOpen] = useState(false)
  const { annualInterestPercent, ...initial } = loanTermsFor(property)
  const [choice, setChoice] = useState(initial)
  const estimate = emiEstimate(property, { ...choice, annualInterestPercent })
  if (!estimate) return null

  return (
    <div className="emi-illustration">
      <div className={styles.summary}>
        <div>
          Estimated EMI
          <div className={styles.payment}>
            <b>{monthlyAmount(estimate.monthly)}</b> / month
          </div>
        </div>
        <div className={styles.terms}>
          <span>
            <CalendarDays size={14} aria-hidden />
            {choice.loanYears} years
          </span>
          <span>
            <LockKeyhole size={14} aria-hidden />
            {annualInterestPercent}% p.a.
          </span>
        </div>
      </div>
      <div className={styles.split}>
        {choice.downPaymentPercent}% down payment
        <span> ({rupees(estimate.downPayment)}) · {rupees(estimate.loan)} loan</span>
      </div>
      <button
        type="button"
        className={'emi-adjust ' + styles.explore}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        Explore all finance options <CirclePlus size={17} aria-hidden />
      </button>
      <Sheet open={open} onOpenChange={setOpen} title="Finance options">
        <Comparison
          property={property}
          initial={choice}
          onApply={(plan) => {
            setChoice(plan)
            setOpen(false)
          }}
        />
      </Sheet>
    </div>
  )
}

function Comparison({
  property,
  initial,
  onApply,
}: {
  property: HomeSummary
  initial: Choice
  onApply: (choice: Choice) => void
}) {
  const [downPaymentPercent, setDown] = useState(initial.downPaymentPercent)
  const [loanYears, setYears] = useState(initial.loanYears)
  const options = financeOptions(property, downPaymentPercent)
  const selected = options.find((plan) => plan.loanYears === loanYears)
  if (!selected) return null

  return (
    <div className={styles.options}>
      <div className={styles.context}>
        <span>{priceLabel(property)}</span>
        <span>
          <LockKeyhole size={14} aria-hidden />
          {loanTermsFor(property).annualInterestPercent}% annual interest
        </span>
      </div>
      <fieldset>
        <legend className={styles.legend}>
          <span>
            <Wallet size={17} aria-hidden />
            Down payment
          </span>
          <b>{rupees(selected.downPayment)}</b>
        </legend>
        <div className={styles.segments}>
          {[20, 30, 40, 50, 60].map((percent) => (
            <label key={percent}>
              <input
                className="sr-only"
                type="radio"
                name="downPayment"
                checked={percent === downPaymentPercent}
                onChange={() => setDown(percent)}
              />
              {percent}%
            </label>
          ))}
        </div>
      </fieldset>
      <div className={styles.loan}>
        Loan amount <b>{rupees(selected.loan)}</b>
      </div>
      <fieldset>
        <legend className="sr-only">Compare loan terms</legend>
        <div className={styles.columns} aria-hidden>
          <span>Term</span>
          <span>Total interest</span>
          <span>Monthly EMI</span>
        </div>
        {options.map((plan) => (
          <label key={plan.loanYears} className={styles.row}>
            <span>
              <input
                type="radio"
                name="loanTerm"
                checked={plan.loanYears === loanYears}
                onChange={() => setYears(plan.loanYears)}
              />
              {plan.loanYears} years
            </span>
            <span>
              <span className="sr-only">Total interest </span>
              {rupees(plan.totalInterest)}
            </span>
            <b>
              <span className="sr-only">Monthly EMI </span>
              {monthlyAmount(plan.monthly)}
            </b>
          </label>
        ))}
      </fieldset>
      <p className={styles.note}>
        Estimates only. Lender rates and fees may vary.
      </p>
      <button
        type="button"
        className={styles.apply}
        onClick={() => onApply({ downPaymentPercent, loanYears })}
      >
        <span aria-live="polite">
          Show {monthlyAmount(selected.monthly)}/month
        </span>
      </button>
    </div>
  )
}
