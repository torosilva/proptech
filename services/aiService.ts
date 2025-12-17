
export const aiService = {
    simulateScenario: async (buildingId: string, params: { delinquencyIncrease?: number; criticalFailure?: boolean }) => {
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 1500));

        // Mock AI "Chain of Thought" Logic
        let analysis = "";
        let impact = "";

        if (params.delinquencyIncrease && params.delinquencyIncrease > 10) {
            analysis = "El modelo detecta una tendencia preocupante. Al superar el 10% de aumento en morosidad, el flujo de caja operativo se compromete.";
            impact = "🔴 ALERTA: Riesgo de iliquidez en 3 meses. Se recomienda activar protocolo de cobranza preventiva y pausar mejoras estéticas no esenciales.";
        } else if (params.criticalFailure) {
            analysis = "Simulando falla en sistema de bombeo principal sin refacciones en stock.";
            impact = "🔥 CRISIS: 48 horas sin agua potable estimadas. Costo de pipas de emergencia superará el presupuesto mensual de mantenimiento en un 200%.";
        } else {
            analysis = "Escenario estable. Las variaciones están dentro de los márgenes operativos normales.";
            impact = "✅ Operación Sostenible. Se sugiere mantener el fondo de reserva actual.";
        }

        return {
            analysis,
            impact,
            graphs: {
                cashflow: [100, 95, 80, 60, 40], // Mock trend line
                satisfaction: [4.8, 4.5, 3.2, 2.1, 1.8]
            }
        };
    }
};
