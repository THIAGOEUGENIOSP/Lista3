import React, { useState, useEffect } from "react";
import { ShoppingCart, Users, Wifi } from "lucide-react";
import ShoppingForm from "./components/ShoppingForm";
import ShoppingList from "./components/ShoppingList";
import MonthTabs from "./components/MonthTabs";
import { supabase, ShoppingItem } from "./lib/supabase";

interface AvailableMonth {
  year_month: string;
  display_name: string;
  item_count: number;
}

function App() {
  const getCurrentMonth = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
      2,
      "0"
    )}`;
  };

  const [items, setItems] = useState<ShoppingItem[]>([]);
  const [availableMonths, setAvailableMonths] = useState<AvailableMonth[]>([]);
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonth());
  const [isLoading, setIsLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(true);

  const fetchAvailableMonths = async () => {
    try {
      const { data, error } = await supabase.rpc("get_available_periods");

      if (error) throw error;

      const months = data || [];
      setAvailableMonths(months);

      // Se não há mês selecionado, selecionar o mês atual ou o mais recente
      if (!selectedMonth) {
        const currentMonth = getCurrentMonth();
        const hasCurrentMonth = months.some(
          (m) => m.year_month === currentMonth
        );
        setSelectedMonth(
          hasCurrentMonth ? currentMonth : months[0]?.year_month || currentMonth
        );
      }
    } catch (error) {
      console.error("Error fetching available months:", error);
    }
  };

  const fetchItems = async () => {
    try {
      // Calculate proper date range for the selected month
      const [year, month] = selectedMonth.split("-").map(Number);
      const startDate = new Date(year, month - 1, 1); // First day of current month
      const endDate = new Date(year, month, 1); // First day of next month

      const { data, error } = await supabase
        .from("shopping_list")
        .select("*")
        .gte("created_at", startDate.toISOString())
        .lt("created_at", endDate.toISOString())
        .order("item_name", { ascending: true });

      if (error) throw error;

      setItems(data || []);
      setIsConnected(true);
    } catch (error) {
      console.error("Error fetching items:", error);
      setIsConnected(false);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAvailableMonths();
  }, []);

  useEffect(() => {
    if (selectedMonth) {
      fetchItems();
    }
  }, [selectedMonth]);

  const handleItemAdded = () => {
    fetchItems();
    fetchAvailableMonths(); // Atualizar lista de meses disponíveis
  };

  const handleItemsChanged = () => {
    fetchItems();
    fetchAvailableMonths(); // Atualizar contadores
  };

  useEffect(() => {
    if (!selectedMonth) return;

    // Configurar real-time subscription
    const channel = supabase
      .channel("shopping_list_changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "shopping_list",
        },
        () => {
          handleItemsChanged();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedMonth]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center"></div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <header className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="p-3 bg-white rounded-full shadow-lg">
              <ShoppingCart className="w-8 h-8 text-blue-600" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            Lista de Compras Compartilhada
          </h1>
          <div className="flex items-center justify-center gap-4 text-sm text-gray-600">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              <span>Colaborativa</span>
            </div>
            <div className="flex items-center gap-2">
              <div
                className={`w-2 h-2 rounded-full ${
                  isConnected ? "bg-green-500" : "bg-red-500"
                }`}
              />
              <Wifi
                className={`w-4 h-4 ${
                  isConnected ? "text-green-600" : "text-red-500"
                }`}
              />
              <span>{isConnected ? "Online" : "Offline"}</span>
            </div>
          </div>
        </header>

        {/* Connection Alert */}
        {!isConnected && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <div className="flex items-center gap-2 text-red-700">
              <div className="w-2 h-2 bg-red-500 rounded-full"></div>
              <span className="font-medium">Conexão perdida</span>
            </div>
            <p className="text-red-600 text-sm mt-1">
              Verifique sua conexão com a internet. Tentando reconectar...
            </p>
          </div>
        )}

        {/* Form */}
        <MonthTabs
          availableMonths={availableMonths}
          selectedMonth={selectedMonth}
          onMonthChange={setSelectedMonth}
          onDataChanged={handleItemsChanged}
        />

        <ShoppingForm
          onItemAdded={handleItemAdded}
          selectedMonth={selectedMonth} // PASS THE PROP!
        />

        {/* List */}
        <ShoppingList items={items} onItemsChanged={handleItemsChanged} />

        {/* Footer */}
        <footer className="text-center mt-8 text-sm text-gray-500">
          <p>
            🛒 Lista compartilhada • Todas as alterações são sincronizadas em
            tempo real
          </p>
        </footer>
      </div>
    </div>
  );
}

export default App;
