/*
# Create shopping list table

1. New Tables
  - `shopping_list`
    - `id` (uuid, primary key)
    - `item_name` (text, required)
    - `quantity` (integer, required)
    - `price` (numeric, required, formatted as money)
    - `purchased` (boolean, default false)
    - `created_at` (timestamp, default now())

2. Security
  - Enable RLS on `shopping_list` table
  - Add policies for public access (read, insert, update, delete)
  - No authentication required for this public shopping list
*/

CREATE TABLE IF NOT EXISTS shopping_list (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_name text NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  price numeric(10,2) NOT NULL CHECK (price >= 0),
  purchased boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE shopping_list ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow read" ON shopping_list
  FOR SELECT USING (true);

CREATE POLICY "Allow insert" ON shopping_list
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow update" ON shopping_list
  FOR UPDATE USING (true);

CREATE POLICY "Allow delete" ON shopping_list
  FOR DELETE USING (true);