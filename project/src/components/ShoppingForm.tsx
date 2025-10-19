import React, { useState, useEffect } from "react";
import { Plus } from "lucide-react";
import { supabase } from "../lib/supabase";

interface ShoppingFormProps {
  onItemAdded: () => void;
  selectedMonth: string | undefined; // Make selectedMonth optional
}

export default function ShoppingForm({
  onItemAdded,
  selectedMonth,
}: ShoppingFormProps) {
  const [itemName, setItemName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [price, setPrice] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [category, setCategory] = useState("");

  const capitalizeText = (text: string) => {
    return text
      .toLowerCase()
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  const handleItemNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formattedText = capitalizeText(e.target.value);
    setItemName(formattedText);
  };
  const formatPrice = (value: string) => {
    const cleaned = value.replace(/\D/g, "");

    if (!cleaned) return "";

    const cents = parseInt(cleaned, 10);
    const reais = cents / 100;

    return reais.toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatPrice(e.target.value);
    setPrice(formatted);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!itemName.trim() || !quantity) return;

    setIsSubmitting(true);

    try {
      const priceNumber = price
        ? parseFloat(price.replace(/\./g, "").replace(",", "."))
        : 0;

      // Check if selectedMonth is valid before splitting
      if (selectedMonth && typeof selectedMonth === "string") {
        const [year, month] = selectedMonth.split("-").map(Number);
        const createdAt = new Date(
          year,
          month - 1,
          new Date().getDate()
        ).toISOString();

        const { error } = await supabase.from("shopping_list").insert([
          {
            item_name: itemName.trim(),
            quantity: parseInt(quantity, 10),
            price: priceNumber,
            purchased: false,
            created_at: createdAt,
          },
        ]);

        if (error) throw error;
      } else {
        console.error("selectedMonth is invalid:", selectedMonth);
        alert("Erro: Mês selecionado inválido.");
        return;
      }

      setItemName("");
      setQuantity("1");
      setPrice("");
      onItemAdded();
    } catch (error) {
      console.error("Error adding item:", error);
      alert("Erro ao adicionar item. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg shadow-md p-6 mb-6 border border-blue-200">
      <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
        <Plus className="w-5 h-5 text-blue-600" />
        Adicionar Item
      </h2>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-1">
            <label
              htmlFor="itemName"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Nome do item *
            </label>
            <input
              type="text"
              id="itemName"
              value={itemName}
              onChange={handleItemNameChange}
              placeholder="Ex: Arroz, Feijão..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors bg-white"
              required
            />
          </div>

          <div>
            <label
              htmlFor="quantity"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Quantidade *
            </label>
            <input
              type="number"
              id="quantity"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              min="1"
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors bg-white"
              required
            />
          </div>

          <div>
            <label
              htmlFor="price"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Valor unitário (R$)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm">
                R$
              </span>
              <input
                type="text"
                id="price"
                value={price}
                onChange={handlePriceChange}
                placeholder="0,00"
                className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors bg-white"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="category"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Categoria
            </label>
            <select
              id="category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors bg-white"
            >
              <option value="">Selecionar...</option>
              <option value="Alimentação">🍎 Alimentação</option>
              <option value="Limpeza">🧽 Limpeza</option>
              <option value="Higiene">🧴 Higiene</option>
              <option value="Bebidas">🥤 Bebidas</option>
              <option value="Padaria">🍞 Padaria</option>
              <option value="Açougue">🥩 Açougue</option>
              <option value="Hortifruti">🥕 Hortifruti</option>
              <option value="Outros">📦 Outros</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting || !itemName.trim() || !quantity}
          className="w-full md:w-auto bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 disabled:bg-gray-400 text-white font-medium py-2 px-6 rounded-md transition-all duration-200 flex items-center justify-center gap-2 shadow-md hover:shadow-lg"
        >
          <Plus className="w-4 h-4" />
          {isSubmitting ? "Adicionando..." : "Adicionar Item"}
        </button>
      </form>
    </div>
  );
}
