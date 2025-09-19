/*
  # Add date filtering support

  1. Changes
    - Add index on created_at for better performance when filtering by date
    - Add function to get available months/years
  
  2. Performance
    - Index on created_at column for faster date queries
*/

-- Add index for better performance on date queries
CREATE INDEX IF NOT EXISTS idx_shopping_list_created_at ON shopping_list(created_at);

-- Function to get available months and years
CREATE OR REPLACE FUNCTION get_available_periods()
RETURNS TABLE(year_month text, display_name text, item_count bigint)
LANGUAGE sql
STABLE
AS $$
  SELECT 
    to_char(created_at, 'YYYY-MM') as year_month,
    to_char(created_at, 'TMMonth YYYY') as display_name,
    count(*) as item_count
  FROM shopping_list 
  GROUP BY to_char(created_at, 'YYYY-MM'), to_char(created_at, 'TMMonth YYYY')
  ORDER BY year_month DESC;
$$;