"use client";

import { useState, useCallback } from "react";
import Icon from "@/components/Icon";

/**
 * Stepper de registo em 3 passos para módulos de marketing.
 * Imitando o fluxo do módulo Comercial.
 * 
 * Props:
 * - currentStep: number (1, 2 ou 3)
 * - onNext: () => void - chamado ao avançar de passo
 * - onBack: () => void - chamado ao voltar um passo
 * - onFinish: (data) => void - chamado ao completar o registo (passo 3)
 * - stepTitle: string - título do passo atual
 * - stepDescription: string - descrição do passo atual
 * - stepOptions: array - opções/fields para cada passo
 * 
 * O componente renderiza 3 passos numerados e mostra o passo atual ativo.
 * Cada passo pode ter campos diferentes definidos pelos pais.
 */
export default function RegistrationStepper({
  currentStep = 1,
  onNext,
  onBack,
  onFinish,
  stepTitle,
  stepDescription,
  stepOptions = [],
}) {
  const [step, setStep] = useState(currentStep);

  const next = useCallback(() => {
    if (step < 3) setStep((s) => s + 1);
    if (step === 3 && onFinish) onFinish();
  }, [step, onFinish]);

  const back = useCallback(() => {
    if (step > 1) setStep((s) => s - 1);
  }, [step]);

  return (
    <div className="space-y-4">
      {/* Título/description do passo atual */}
      <div className="flex items-start gap-2">
        <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-primary text-primary-foreground">
          {step}
        </div>
        <div className="flex-1">
          <h3 className="font-medium text-foreground">{stepTitle}</h3>
          <p className="text-muted-foreground text-sm">{stepDescription}</p>
        </div>
      </div>

      {/* Linha do stepper */}
      <div className="flex items-center gap-6 mt-4 border-t border-border pt-4">
        {[1, 2, 3].map((num) => (
          <div key={num} className={
            `flex-1 ${num < step ? "text-primary" : "text-muted-foreground"} ${num === step ? "font-medium" : "text-sm"}`
          }>
            {num}
          </div>
        ))}
      </div>

      {/* Campos do passo atual */}
      {stepOptions[step - 1] && (
        <div className="mt-4 space-y-4">
          {stepOptions[step - 1].map((option, idx) => {
            const { label, name, type = "text", placeholder, disabled } = option;
            return (
              <div key={idx} className="space-y-2">
                <label className="block text-sm font-medium text-foreground">{label}</label>
                <input
                  type={type}
                  name={name}
                  className={`w-full rounded-lg border border-border px-3 py-2 transition-colors focus:outline-none focus:ring-2 focus:ring-primary/40 ${disabled ? "bg-muted/30" : ""}`}
                  placeholder={placeholder}
                  disabled={disabled}
                  readOnly={disabled}
                />
              </div>
            );
          })}
        </div>
      )}

      {/* Botões de navegação */}
      <div className="flex justify-between mt-6 pt-6 border-t border-border">
        {step > 1 ? (
          <button
            type="button"
            onClick={back}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-4 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/10"
          >
            <Icon name="arrow_left" className="text-base" /> Anterior
          </button>
        ) : null}
        <button
          type="button"
          onClick={next}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
        >
          {step < 3 ? "Próximo" : "Concluir"}
        </button>
      </div>
    </div>
  );
}