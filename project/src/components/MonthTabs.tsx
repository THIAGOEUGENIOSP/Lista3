import React from "react";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  Copy,
  AlertTriangle,
  Trash2,
} from "lucide-react";
import { supabase } from "../lib/supabase";

interface MonthTabsProps {
  availableMonths: {
    year_month: string;
    display_name: string;
    item_count: number;
  }[];
  selectedMonth: string;
  onMonthChange: (month: string) => void;
  onDataChanged: () => void;
}

export default function MonthTabs({
  availableMonths,
  selectedMonth,
  onMonthChange,
  onDataChanged,
}: MonthTabsProps) {
  const currentIndex = availableMonths.findIndex(
    (month) => month.year_month === selectedMonth
  );
  const [isZeringPrices, setIsZeringPrices] = React.useState(false);
  const [isCopyingList, setIsCopyingList] = React.useState(false);

  const goToPrevious = () => {
    if (currentIndex < availableMonths.length - 1) {
      onMonthChange(availableMonths[currentIndex + 1].year_month);
    }
  };

  const goToNext = () => {
    if (currentIndex > 0) {
      onMonthChange(availableMonths[currentIndex - 1].year_month);
    }
  };

  const handleZeroPrices = async () => {
    if (!selectedMonth) return;

    const confirmed = confirm(
      `Tem certeza que deseja zerar todos os preços da lista de ${
        availableMonths.find((m) => m.year_month === selectedMonth)
          ?.display_name
      }?\n\nEsta ação não pode ser desfeita.`
    );

    if (!confirmed) return;

    setIsZeringPrices(true);

    try {
      // Calculate proper date range for the selected month
      const startDate = `${selectedMonth}-01`;
      const [year, month] = selectedMonth.split("-").map(Number);
      const nextMonth = new Date(year, month, 1);
      const endDate = nextMonth.toISOString().split("T")[0];

      const { error } = await supabase
        .from("shopping_list")
        .update({ price: 0 })
        .gte("created_at", startDate)
        .lt("created_at", endDate);

      if (error) throw error;

      onDataChanged();
      alert("Preços zerados com sucesso!");
    } catch (error) {
      console.error("Error zeroing prices:", error);
      alert("Erro ao zerar preços. Tente novamente.");
    } finally {
      setIsZeringPrices(false);
    }
  };

  const handleCopyToNextMonth = async () => {
    if (!selectedMonth) return;

    // Calculate next month
    const [year, month] = selectedMonth.split("-").map(Number);
    const nextMonthDate = new Date(year, month, 1); // This gives us next month
    const nextMonth = `${nextMonthDate.getFullYear()}-${String(
      nextMonthDate.getMonth() + 1
    ).padStart(2, "0")}`;

    const nextMonthName = nextMonthDate.toLocaleDateString("pt-BR", {
      month: "long",
      year: "numeric",
    });

    const confirmed = confirm(
      `Deseja copiar todos os itens da lista atual para ${nextMonthName}?\n\nOs itens serão copiados como "não comprados" e com os mesmos preços.`
    );

    if (!confirmed) return;

    setIsCopyingList(true);

    try {
      // Get items from current month
      const startDate = `${selectedMonth}-01`;
      const [currentYear, currentMonth] = selectedMonth.split("-").map(Number);
      const currentNextMonth = new Date(currentYear, currentMonth, 1);
      const endDate = currentNextMonth.toISOString().split("T")[0];

      const { data: currentItems, error: fetchError } = await supabase
        .from("shopping_list")
        .select("item_name, quantity, price")
        .gte("created_at", startDate)
        .lt("created_at", endDate);

      if (fetchError) throw fetchError;

      if (!currentItems || currentItems.length === 0) {
        alert("Não há itens para copiar neste mês.");
        return;
      }

      // Prepare items for next month
      const itemsToInsert = currentItems.map((item) => ({
        ...item,
        purchased: false,
        created_at: nextMonthDate.toISOString(),
      }));

      const { error: insertError } = await supabase
        .from("shopping_list")
        .insert(itemsToInsert);

      if (insertError) throw insertError;

      onDataChanged();

      // Switch to the new month
      onMonthChange(nextMonth);

      alert(
        `${currentItems.length} itens copiados para ${nextMonthName} com sucesso!`
      );
    } catch (error) {
      console.error("Error copying list:", error);
      alert("Erro ao copiar lista. Tente novamente.");
    } finally {
      setIsCopyingList(false);
    }
  };

  const handleDeleteList = async () => {
    if (
      window.confirm(
        `Tem certeza que deseja apagar a lista de ${selectedMonth}? Esta ação é irreversível!`
      )
    ) {
      try {
        // Calculate proper date range for the selected month
        const [year, month] = selectedMonth.split("-").map(Number);
        const startDate = new Date(year, month - 1, 1); // First day of current month
        const endDate = new Date(year, month, 1); // First day of next month

        const { data, error } = await supabase
          .from("shopping_list")
          .delete()
          .gte("created_at", startDate.toISOString())
          .lt("created_at", endDate.toISOString());

        if (error) throw error;

        onDataChanged(); // Refresh the list
        alert(`Lista de ${selectedMonth} apagada com sucesso!`);
      } catch (error) {
        console.error("Error deleting list:", error);
        alert("Erro ao apagar a lista. Tente novamente.");
      }
    }
  };

  if (availableMonths.length === 0) {
    return null;
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-4 mb-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
        <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-blue-600" />
          Período
        </h3>

        {/* Botões de Ação */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleZeroPrices}
            disabled={isZeringPrices || !selectedMonth}
            className="flex items-center gap-2 px-3 py-2 bg-orange-500 hover:bg-orange-600 disabled:bg-gray-400 text-white text-sm font-medium rounded-lg transition-colors shadow-sm"
            title="Zerar todos os preços deste mês"
          >
            {isZeringPrices ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <DollarSign className="w-4 h-4" />
            )}
            {isZeringPrices ? "Zerando..." : "Zerar Preços"}
          </button>

          <button
            onClick={handleCopyToNextMonth}
            disabled={isCopyingList || !selectedMonth}
            className="flex items-center gap-2 px-3 py-2 bg-green-500 hover:bg-green-600 disabled:bg-gray-400 text-white text-sm font-medium rounded-lg transition-colors shadow-sm"
            title="Copiar lista para o próximo mês"
          >
            {isCopyingList ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <Copy className="w-4 h-4" />
            )}
            {isCopyingList ? "Copiando..." : "Copiar p/ Próximo"}
          </button>
          <button
            onClick={handleDeleteList}
            className="flex items-center gap-2 px-3 py-2 bg-red-500 hover:bg-red-600 text-white text-sm font-medium rounded-lg transition-colors shadow-sm"
            title="Apagar a lista deste mês"
          >
            <Trash2 className="w-4 h-4" />
            Apagar Lista
          </button>
        </div>

        {/* Navegação mobile */}
        <div className="flex items-center gap-2 md:hidden">
          <button
            onClick={goToPrevious}
            disabled={currentIndex >= availableMonths.length - 1}
            className="p-2 rounded-lg border border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="px-3 py-2 bg-blue-50 border border-blue-200 rounded-lg text-sm font-medium text-blue-700 min-w-[120px] text-center">
            {
              availableMonths.find((m) => m.year_month === selectedMonth)
                ?.display_name
            }
          </div>

          <button
            onClick={goToNext}
            disabled={currentIndex <= 0}
            className="p-2 rounded-lg border border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Abas desktop */}
      <div className="hidden md:flex flex-wrap gap-2">
        {availableMonths.map((month) => (
          <button
            key={month.year_month}
            onClick={() => onMonthChange(month.year_month)}
            className={`px-4 py-2 rounded-lg border transition-all duration-200 ${
              selectedMonth === month.year_month
                ? "bg-blue-600 text-white border-blue-600 shadow-md"
                : "bg-white text-gray-700 border-gray-300 hover:bg-blue-50 hover:border-blue-300"
            }`}
          >
            <div className="flex flex-col items-center">
              <span className="font-medium text-sm">{month.display_name}</span>
              <span
                className={`text-xs ${
                  selectedMonth === month.year_month
                    ? "text-blue-100"
                    : "text-gray-500"
                }`}
              >
                {month.item_count} {month.item_count === 1 ? "item" : "itens"}
              </span>
            </div>
          </button>
        ))}
      </div>

      {/* Informações do período atual - mobile */}
      <div className="md:hidden mt-3 text-center">
        <span className="text-sm text-gray-600">
          {availableMonths.find((m) => m.year_month === selectedMonth)
            ?.item_count || 0}{" "}
          itens neste período
        </span>
      </div>
    </div>
  );
}
