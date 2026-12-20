ALTER TABLE public.profiles
  ADD COLUMN lifestyle text,
  ADD COLUMN birth_year smallint,
  ADD COLUMN sex text CHECK (sex IN ('female','male')),
  ADD COLUMN height_cm numeric CHECK (height_cm BETWEEN 90 AND 250),
  ADD COLUMN weight_kg numeric CHECK (weight_kg BETWEEN 25 AND 350),
  ADD COLUMN target_weight_kg numeric CHECK (target_weight_kg BETWEEN 25 AND 350),
  ADD COLUMN activity_level text CHECK (activity_level IN ('sedentary','light','moderate','active','very_active')),
  ADD COLUMN fitness_goal text CHECK (fitness_goal IN ('lose','maintain','muscle','gain','general')),
  ADD COLUMN diet_preference text CHECK (diet_preference IN ('vegetarian','vegan','non_vegetarian','mixed')),
  ADD COLUMN allergies text;

CREATE TABLE public.foods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  food_group text NOT NULL CHECK (food_group IN ('protein','carbs','fats','fruit','vegetables')),
  diet text NOT NULL CHECK (diet IN ('vegan','vegetarian','egg','non_vegetarian')),
  serving_label text NOT NULL,
  serving_grams numeric NOT NULL CHECK (serving_grams > 0),
  kcal_100g numeric NOT NULL,
  protein_100g numeric NOT NULL,
  carbs_100g numeric NOT NULL,
  fat_100g numeric NOT NULL,
  fiber_100g numeric,
  micros_100g jsonb NOT NULL DEFAULT '{}'::jsonb,
  source text NOT NULL DEFAULT 'USDA FoodData Central, SR Legacy (2018)',
  source_id text,
  source_name text,
  image_url text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.foods TO authenticated;
GRANT ALL ON public.foods TO service_role;
ALTER TABLE public.foods ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in people read foods" ON public.foods FOR SELECT TO authenticated USING (true);

CREATE TABLE public.food_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  log_date date NOT NULL,
  meal text NOT NULL CHECK (meal IN ('breakfast','first_meal','lunch','snack','pre_workout','post_workout','dinner','shift_meal')),
  food_id uuid NOT NULL REFERENCES public.foods(id),
  servings numeric NOT NULL CHECK (servings > 0 AND servings <= 50),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX food_logs_user_date_idx ON public.food_logs (user_id, log_date, created_at);
CREATE INDEX food_logs_food_id_idx ON public.food_logs (food_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.food_logs TO authenticated;
GRANT ALL ON public.food_logs TO service_role;
ALTER TABLE public.food_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own food logs read" ON public.food_logs FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Own food logs insert" ON public.food_logs FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Own food logs update" ON public.food_logs FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Own food logs delete" ON public.food_logs FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
CREATE TRIGGER food_logs_set_updated_at BEFORE UPDATE ON public.food_logs FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.foods (slug,name,food_group,diet,serving_label,serving_grams,kcal_100g,protein_100g,carbs_100g,fat_100g,fiber_100g,micros_100g,source_id,source_name,sort_order) VALUES
('egg','Egg, boiled','protein','egg','1 large egg',50,155.0,12.58,1.12,10.61,0.0,'{"vitamin_k_ug": 0.3, "vitamin_a_ug": 149.0, "vitamin_d_ug": 2.2, "iron_mg": 1.19, "magnesium_mg": 10.0, "folate_ug": 44.0, "vitamin_b12_ug": 1.11, "calcium_mg": 50.0, "potassium_mg": 126.0, "zinc_mg": 1.05}'::jsonb,'173424','Egg, whole, cooked, hard-boiled',0),
('chicken-breast','Chicken breast, roasted','protein','non_vegetarian','100 g',100,165.0,31.02,0.0,3.57,0.0,'{"vitamin_d_ug": 0.1, "vitamin_a_ug": 6.0, "calcium_mg": 15.0, "potassium_mg": 256.0, "zinc_mg": 1.0, "iron_mg": 1.04, "magnesium_mg": 29.0, "folate_ug": 4.0, "vitamin_b12_ug": 0.34, "vitamin_k_ug": 0.3}'::jsonb,'171477','Chicken, broilers or fryers, breast, meat only, cooked, roasted',1),
('salmon','Salmon, cooked','protein','non_vegetarian','1 fillet portion (85 g)',85,206.0,22.1,0.0,12.35,0.0,'{"calcium_mg": 15.0, "vitamin_a_ug": 69.0, "vitamin_d_ug": 13.1, "vitamin_k_ug": 0.1, "potassium_mg": 384.0, "zinc_mg": 0.43, "vitamin_c_mg": 3.7, "folate_ug": 34.0, "vitamin_b12_ug": 2.8, "iron_mg": 0.34, "magnesium_mg": 30.0}'::jsonb,'175168','Fish, salmon, Atlantic, farmed, cooked, dry heat',2),
('tofu','Tofu, firm','protein','vegan','½ cup (126 g)',126,144.0,17.27,2.78,8.72,2.3,'{"iron_mg": 2.66, "magnesium_mg": 58.0, "vitamin_c_mg": 0.2, "folate_ug": 29.0, "calcium_mg": 683.0, "potassium_mg": 237.0, "zinc_mg": 1.57}'::jsonb,'172475','Tofu, raw, firm, prepared with calcium sulfate',3),
('milk','Milk, whole','protein','vegetarian','1 cup (244 g)',244,61.0,3.15,4.8,3.25,0.0,'{"vitamin_a_ug": 46.0, "vitamin_d_ug": 1.3, "folate_ug": 5.0, "iron_mg": 0.03, "magnesium_mg": 10.0, "vitamin_b12_ug": 0.45, "vitamin_k_ug": 0.3, "calcium_mg": 113.0, "potassium_mg": 132.0, "zinc_mg": 0.37}'::jsonb,'171265','Milk, whole, 3.25% milkfat, with added vitamin D',4),
('greek-yogurt','Greek yogurt, plain','protein','vegetarian','1 small tub (170 g)',170,97.0,9.0,3.98,5.0,0.0,'{"magnesium_mg": 11.0, "vitamin_a_ug": 2.0, "folate_ug": 5.0, "vitamin_b12_ug": 0.75, "calcium_mg": 100.0, "potassium_mg": 141.0, "zinc_mg": 0.52}'::jsonb,'171304','Yogurt, Greek, plain, whole milk',5),
('curd','Curd (plain yogurt)','protein','vegetarian','1 cup (245 g)',245,61.0,3.47,4.66,3.25,0.0,'{"vitamin_k_ug": 0.2, "vitamin_a_ug": 27.0, "vitamin_d_ug": 0.1, "iron_mg": 0.05, "magnesium_mg": 12.0, "vitamin_c_mg": 0.5, "folate_ug": 7.0, "vitamin_b12_ug": 0.37, "calcium_mg": 121.0, "potassium_mg": 155.0, "zinc_mg": 0.59}'::jsonb,'171284','Yogurt, plain, whole milk',6),
('lentils','Lentils (dal), boiled','protein','vegan','1 cup (198 g)',198,116.0,9.02,20.13,0.38,7.9,'{"vitamin_k_ug": 1.7, "iron_mg": 3.33, "magnesium_mg": 36.0, "vitamin_c_mg": 1.5, "folate_ug": 181.0, "calcium_mg": 19.0, "potassium_mg": 369.0, "zinc_mg": 1.27}'::jsonb,'172421','Lentils, mature seeds, cooked, boiled, without salt',7),
('chickpeas','Chickpeas (chana), boiled','protein','vegan','1 cup (164 g)',164,164.0,8.86,27.42,2.59,7.6,'{"vitamin_k_ug": 4.0, "vitamin_a_ug": 1.0, "calcium_mg": 49.0, "potassium_mg": 291.0, "zinc_mg": 1.53, "iron_mg": 2.89, "magnesium_mg": 48.0, "vitamin_c_mg": 1.3, "folate_ug": 172.0}'::jsonb,'173757','Chickpeas (garbanzo beans, bengal gram), mature seeds, cooked, boiled, without salt',8),
('kidney-beans','Kidney beans (rajma), boiled','protein','vegan','100 g',100,127.0,8.67,22.8,0.5,7.4,'{"vitamin_k_ug": 8.4, "calcium_mg": 28.0, "potassium_mg": 403.0, "zinc_mg": 1.07, "iron_mg": 2.94, "magnesium_mg": 45.0, "vitamin_c_mg": 1.2, "folate_ug": 130.0}'::jsonb,'175194','Beans, kidney, red, mature seeds, cooked, boiled, without salt',9),
('mung-beans','Mung beans (moong), boiled','protein','vegan','100 g',100,105.0,7.02,19.15,0.38,7.6,'{"vitamin_k_ug": 2.7, "vitamin_a_ug": 1.0, "calcium_mg": 27.0, "potassium_mg": 266.0, "zinc_mg": 0.84, "iron_mg": 1.4, "magnesium_mg": 48.0, "vitamin_c_mg": 1.0, "folate_ug": 159.0}'::jsonb,'174257','Mung beans, mature seeds, cooked, boiled, without salt',10),
('soybeans','Soybeans, boiled','protein','vegan','100 g',100,172.0,18.21,8.36,8.97,6.0,'{"vitamin_k_ug": 19.2, "calcium_mg": 102.0, "potassium_mg": 515.0, "zinc_mg": 1.15, "iron_mg": 5.14, "magnesium_mg": 86.0, "vitamin_c_mg": 1.7, "folate_ug": 54.0}'::jsonb,'174299','Soybeans, mature seeds, cooked, boiled, with salt',11),
('peanut-butter','Peanut butter','protein','vegan','2 tablespoons (32 g)',32,598.0,22.21,22.31,51.36,5.0,'{"potassium_mg": 558.0, "iron_mg": 1.74, "magnesium_mg": 168.0, "vitamin_k_ug": 0.3, "folate_ug": 87.0, "zinc_mg": 2.51, "calcium_mg": 49.0}'::jsonb,'174266','Peanut butter, smooth style, with salt (Includes foods for USDA''s Food Distribution Program)',12),
('oats','Oats, dry','carbs','vegan','40 g',40,389.0,16.89,66.27,6.9,10.6,'{"iron_mg": 4.72, "magnesium_mg": 177.0, "folate_ug": 56.0, "calcium_mg": 54.0, "potassium_mg": 429.0, "zinc_mg": 3.97}'::jsonb,'169705','Oats (Includes foods for USDA''s Food Distribution Program)',13),
('white-rice','White rice, cooked','carbs','vegan','1 cup (158 g)',158,130.0,2.69,28.17,0.28,0.4,'{"folate_ug": 58.0, "iron_mg": 1.2, "magnesium_mg": 12.0, "calcium_mg": 10.0, "potassium_mg": 35.0, "zinc_mg": 0.49}'::jsonb,'168878','Rice, white, long-grain, regular, enriched, cooked',14),
('brown-rice','Brown rice, cooked','carbs','vegan','100 g',100,123.0,2.74,25.58,0.97,1.6,'{"iron_mg": 0.56, "magnesium_mg": 39.0, "folate_ug": 9.0, "vitamin_k_ug": 0.2, "calcium_mg": 3.0, "potassium_mg": 86.0, "zinc_mg": 0.71}'::jsonb,'169704','Rice, brown, long-grain, cooked (Includes foods for USDA''s Food Distribution Program)',15),
('chapati','Chapati (roti)','carbs','vegan','1 piece (68 g)',68,297.0,11.25,46.36,7.45,4.9,'{"calcium_mg": 93.0, "potassium_mg": 266.0, "zinc_mg": 1.57, "iron_mg": 3.01, "magnesium_mg": 62.0, "folate_ug": 61.0}'::jsonb,'171844','Bread, chapati or roti, plain, commercially prepared',16),
('whole-wheat-bread','Whole wheat bread','carbs','vegan','1 slice (32 g)',32,252.0,12.45,42.71,3.5,6.0,'{"calcium_mg": 161.0, "potassium_mg": 254.0, "zinc_mg": 1.77, "iron_mg": 2.47, "magnesium_mg": 75.0, "folate_ug": 42.0, "vitamin_k_ug": 7.8}'::jsonb,'172688','Bread, whole-wheat, commercially prepared',17),
('sweet-potato','Sweet potato, baked','carbs','vegan','1 medium (114 g)',114,90.0,2.01,20.71,0.15,3.3,'{"vitamin_a_ug": 961.0, "iron_mg": 0.69, "magnesium_mg": 27.0, "vitamin_k_ug": 2.3, "calcium_mg": 38.0, "potassium_mg": 475.0, "zinc_mg": 0.32, "folate_ug": 6.0, "vitamin_c_mg": 19.6}'::jsonb,'168483','Sweet potato, cooked, baked in skin, flesh, without salt',18),
('potato','Potato, boiled','carbs','vegan','1 potato (136 g)',136,87.0,1.87,20.13,0.1,1.8,'{"calcium_mg": 5.0, "potassium_mg": 379.0, "zinc_mg": 0.3, "vitamin_c_mg": 13.0, "folate_ug": 10.0, "iron_mg": 0.31, "magnesium_mg": 22.0, "vitamin_k_ug": 2.2}'::jsonb,'170438','Potatoes, boiled, cooked in skin, flesh, without salt',19),
('banana','Banana','fruit','vegan','1 medium (118 g)',118,89.0,1.09,22.84,0.33,2.6,'{"vitamin_a_ug": 3.0, "vitamin_k_ug": 0.5, "vitamin_c_mg": 8.7, "folate_ug": 20.0, "iron_mg": 0.26, "magnesium_mg": 27.0, "calcium_mg": 5.0, "potassium_mg": 358.0, "zinc_mg": 0.15}'::jsonb,'173944','Bananas, raw',20),
('apple','Apple','fruit','vegan','1 medium (182 g)',182,52.0,0.26,13.81,0.17,2.4,'{"folate_ug": 3.0, "calcium_mg": 6.0, "potassium_mg": 107.0, "zinc_mg": 0.04, "vitamin_k_ug": 2.2, "vitamin_a_ug": 3.0, "iron_mg": 0.12, "magnesium_mg": 5.0, "vitamin_c_mg": 4.6}'::jsonb,'171688','Apples, raw, with skin (Includes foods for USDA''s Food Distribution Program)',21),
('orange','Orange','fruit','vegan','1 fruit (131 g)',131,47.0,0.94,11.75,0.12,2.4,'{"vitamin_a_ug": 11.0, "calcium_mg": 40.0, "potassium_mg": 181.0, "zinc_mg": 0.07, "vitamin_c_mg": 53.2, "folate_ug": 30.0, "iron_mg": 0.1, "magnesium_mg": 10.0}'::jsonb,'169097','Oranges, raw, all commercial varieties',22),
('mango','Mango','fruit','vegan','100 g',100,60.0,0.82,14.98,0.38,1.6,'{"vitamin_k_ug": 4.2, "calcium_mg": 11.0, "potassium_mg": 168.0, "zinc_mg": 0.09, "vitamin_a_ug": 54.0, "vitamin_c_mg": 36.4, "iron_mg": 0.16, "magnesium_mg": 10.0, "folate_ug": 43.0}'::jsonb,'169910','Mangos, raw',23),
('almonds','Almonds','fats','vegan','28 g (a handful)',28,579.0,21.15,21.55,49.93,12.5,'{"iron_mg": 3.71, "magnesium_mg": 270.0, "folate_ug": 44.0, "calcium_mg": 269.0, "potassium_mg": 733.0, "zinc_mg": 3.12}'::jsonb,'170567','Nuts, almonds',24),
('walnuts','Walnuts','fats','vegan','28 g (a handful)',28,654.0,15.23,13.71,65.21,6.7,'{"calcium_mg": 98.0, "vitamin_k_ug": 2.7, "vitamin_a_ug": 1.0, "iron_mg": 2.91, "magnesium_mg": 158.0, "vitamin_c_mg": 1.3, "folate_ug": 98.0, "potassium_mg": 441.0, "zinc_mg": 3.09}'::jsonb,'170187','Nuts, walnuts, english',25),
('peanuts','Peanuts, dry roasted','fats','vegan','28 g (a handful)',28,587.0,24.35,21.26,49.66,8.4,'{"iron_mg": 1.58, "magnesium_mg": 178.0, "folate_ug": 97.0, "calcium_mg": 58.0, "potassium_mg": 634.0, "zinc_mg": 2.77}'::jsonb,'173806','Peanuts, all types, dry-roasted, without salt',26),
('pumpkin-seeds','Pumpkin seeds','fats','vegan','28 g (a handful)',28,559.0,30.23,10.71,49.05,6.0,'{"vitamin_c_mg": 1.9, "folate_ug": 58.0, "vitamin_a_ug": 1.0, "iron_mg": 8.82, "magnesium_mg": 592.0, "vitamin_k_ug": 7.3, "calcium_mg": 46.0, "potassium_mg": 809.0, "zinc_mg": 7.81}'::jsonb,'170556','Seeds, pumpkin and squash seed kernels, dried',27),
('olive-oil','Olive oil','fats','vegan','1 tablespoon (13.5 g)',13.5,884.0,0.0,0.0,100.0,0.0,'{"calcium_mg": 1.0, "potassium_mg": 1.0, "iron_mg": 0.56, "vitamin_k_ug": 60.2}'::jsonb,'171413','Oil, olive, salad or cooking',28),
('ghee','Ghee','fats','vegetarian','1 teaspoon (5 g)',5,900.0,0.0,0.0,100.0,0.0,'{}'::jsonb,'171314','Butter, Clarified butter (ghee)',29),
('spinach','Spinach, raw','vegetables','vegan','1 cup (30 g)',30,23.0,2.86,3.63,0.39,2.2,'{"calcium_mg": 99.0, "potassium_mg": 558.0, "zinc_mg": 0.53, "iron_mg": 2.71, "magnesium_mg": 79.0, "vitamin_c_mg": 28.1, "folate_ug": 194.0, "vitamin_k_ug": 482.9, "vitamin_a_ug": 469.0}'::jsonb,'168462','Spinach, raw',30),
('broccoli','Broccoli, raw','vegetables','vegan','1 cup chopped (91 g)',91,34.0,2.82,6.64,0.37,2.6,'{"calcium_mg": 47.0, "potassium_mg": 316.0, "zinc_mg": 0.41, "iron_mg": 0.73, "magnesium_mg": 21.0, "vitamin_c_mg": 89.2, "vitamin_k_ug": 101.6, "folate_ug": 63.0, "vitamin_a_ug": 31.0}'::jsonb,'170379','Broccoli, raw',31),
('carrot','Carrot, raw','vegetables','vegan','1 medium (61 g)',61,41.0,0.93,9.58,0.24,2.8,'{"vitamin_k_ug": 13.2, "iron_mg": 0.3, "magnesium_mg": 12.0, "vitamin_c_mg": 5.9, "folate_ug": 19.0, "calcium_mg": 33.0, "potassium_mg": 320.0, "zinc_mg": 0.24, "vitamin_a_ug": 835.0}'::jsonb,'170393','Carrots, raw',32),
('cucumber','Cucumber','vegetables','vegan','½ cup slices (52 g)',52,15.0,0.65,3.63,0.11,0.5,'{"vitamin_a_ug": 5.0, "calcium_mg": 16.0, "potassium_mg": 147.0, "zinc_mg": 0.2, "vitamin_k_ug": 16.4, "vitamin_c_mg": 2.8, "folate_ug": 7.0, "iron_mg": 0.28, "magnesium_mg": 13.0}'::jsonb,'168409','Cucumber, with peel, raw',33),
('beetroot','Beetroot, raw','vegetables','vegan','1 beet (82 g)',82,43.0,1.61,9.56,0.17,2.8,'{"vitamin_a_ug": 2.0, "calcium_mg": 16.0, "potassium_mg": 325.0, "zinc_mg": 0.35, "vitamin_c_mg": 4.9, "folate_ug": 109.0, "iron_mg": 0.8, "magnesium_mg": 23.0, "vitamin_k_ug": 0.2}'::jsonb,'169145','Beets, raw',34),
('tomato','Tomato','vegetables','vegan','1 medium (123 g)',123,18.0,0.88,3.89,0.2,1.2,'{"vitamin_c_mg": 13.7, "vitamin_a_ug": 42.0, "calcium_mg": 10.0, "potassium_mg": 237.0, "zinc_mg": 0.17, "vitamin_k_ug": 7.9, "iron_mg": 0.27, "magnesium_mg": 11.0, "folate_ug": 15.0}'::jsonb,'170457','Tomatoes, red, ripe, raw, year round average',35);
