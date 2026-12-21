CREATE TABLE public.workout_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  level text NOT NULL CHECK (level IN ('beginner','intermediate','advanced')),
  focus text NOT NULL,
  minutes integer NOT NULL CHECK (minutes > 0),
  summary text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.workout_plans TO authenticated;
GRANT ALL ON public.workout_plans TO service_role;
ALTER TABLE public.workout_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in people can read workout plans" ON public.workout_plans FOR SELECT TO authenticated USING (true);

CREATE TABLE public.workout_plan_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES public.workout_plans(id) ON DELETE CASCADE,
  exercise_id uuid NOT NULL REFERENCES public.exercises(id) ON DELETE CASCADE,
  position integer NOT NULL,
  sets integer NOT NULL CHECK (sets > 0),
  reps text NOT NULL,
  rest_seconds integer NOT NULL CHECK (rest_seconds >= 0),
  UNIQUE (plan_id, position)
);
CREATE INDEX workout_plan_items_exercise_idx ON public.workout_plan_items (exercise_id);
GRANT SELECT ON public.workout_plan_items TO authenticated;
GRANT ALL ON public.workout_plan_items TO service_role;
ALTER TABLE public.workout_plan_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in people can read workout plan items" ON public.workout_plan_items FOR SELECT TO authenticated USING (true);

CREATE TABLE public.workout_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  log_date date NOT NULL,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  plan_id uuid REFERENCES public.workout_plans(id) ON DELETE SET NULL,
  finished_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX workout_sessions_user_date_idx ON public.workout_sessions (user_id, log_date DESC, created_at DESC, id);
CREATE INDEX workout_sessions_plan_idx ON public.workout_sessions (plan_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workout_sessions TO authenticated;
GRANT ALL ON public.workout_sessions TO service_role;
ALTER TABLE public.workout_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own workouts read" ON public.workout_sessions FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Own workouts insert" ON public.workout_sessions FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Own workouts update" ON public.workout_sessions FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Own workouts delete" ON public.workout_sessions FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
CREATE TRIGGER workout_sessions_set_updated_at BEFORE UPDATE ON public.workout_sessions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.workout_sets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  session_id uuid NOT NULL REFERENCES public.workout_sessions(id) ON DELETE CASCADE,
  exercise_id uuid NOT NULL REFERENCES public.exercises(id) ON DELETE RESTRICT,
  reps integer NOT NULL CHECK (reps BETWEEN 1 AND 1000),
  weight_kg numeric CHECK (weight_kg IS NULL OR (weight_kg > 0 AND weight_kg <= 1000)),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX workout_sets_session_idx ON public.workout_sets (session_id, created_at, id);
CREATE INDEX workout_sets_user_exercise_idx ON public.workout_sets (user_id, exercise_id, created_at DESC);
CREATE INDEX workout_sets_exercise_idx ON public.workout_sets (exercise_id);
GRANT SELECT, INSERT, DELETE ON public.workout_sets TO authenticated;
GRANT ALL ON public.workout_sets TO service_role;
ALTER TABLE public.workout_sets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own sets read" ON public.workout_sets FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Own sets insert" ON public.workout_sets FOR INSERT TO authenticated WITH CHECK (
  user_id = (select auth.uid())
  AND EXISTS (SELECT 1 FROM public.workout_sessions s WHERE s.id = session_id AND s.user_id = (select auth.uid()))
);
CREATE POLICY "Own sets delete" ON public.workout_sets FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

CREATE VIEW public.workout_session_totals WITH (security_invoker = on) AS
SELECT s.id AS session_id,
       s.user_id,
       count(w.id)::integer AS set_count,
       count(DISTINCT w.exercise_id)::integer AS exercise_count,
       coalesce(sum(w.reps), 0)::integer AS reps,
       coalesce(sum(w.reps * coalesce(w.weight_kg, 0)), 0)::numeric AS volume_kg
FROM public.workout_sessions s
LEFT JOIN public.workout_sets w ON w.session_id = s.id
GROUP BY s.id, s.user_id;
GRANT SELECT ON public.workout_session_totals TO authenticated;
GRANT SELECT ON public.workout_session_totals TO service_role;

CREATE TABLE public.water_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  log_date date NOT NULL,
  ml integer NOT NULL CHECK (ml BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX water_logs_user_date_idx ON public.water_logs (user_id, log_date, created_at);
GRANT SELECT, INSERT, DELETE ON public.water_logs TO authenticated;
GRANT ALL ON public.water_logs TO service_role;
ALTER TABLE public.water_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own water read" ON public.water_logs FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Own water insert" ON public.water_logs FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Own water delete" ON public.water_logs FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

INSERT INTO public.exercises (slug,name,category,equipment,difficulty,primary_muscles,secondary_muscles,summary,steps,cues,mistakes,easier,harder,sort_order) VALUES
('incline-dumbbell-press','Incline dumbbell press','upper','Dumbbells and incline bench','intermediate',ARRAY['chest','shoulders']::text[],ARRAY['triceps']::text[],'A press on a tilted bench that puts more work on the upper chest.',ARRAY['Set the bench to a low incline, about 30 degrees, and sit back with a dumbbell on each thigh.','Bring the dumbbells to the sides of your chest, palms facing forward.','Press them up until your arms are straight above your shoulders.','Lower them slowly to the sides of your chest.']::text[],ARRAY['Shoulder blades pulled back into the bench.','Wrists straight above your elbows.','Take two seconds to lower.']::text[],ARRAY['Setting the bench too steep, which turns it into a shoulder press.','Banging the dumbbells together at the top.','Lifting the hips off the bench.']::text[],'Use lighter dumbbells or lower the incline.','Use heavier dumbbells or pause for a second at the bottom.',310),
('dumbbell-fly','Dumbbell fly','upper','Dumbbells and bench','intermediate',ARRAY['chest']::text[],ARRAY['shoulders']::text[],'Opens and closes the arms in a wide arc to stretch and work the chest.',ARRAY['Lie on a flat bench holding two dumbbells above your chest, palms facing each other.','Bend your elbows slightly and keep that bend.','Open your arms out to the sides until you feel a stretch across your chest.','Bring the dumbbells back together above your chest along the same arc.']::text[],ARRAY['Move as if hugging a wide tree.','Keep the same small bend in your elbows.','Go slowly on the way down.']::text[],ARRAY['Lowering the dumbbells too far.','Bending the elbows more and turning it into a press.','Using a weight that is too heavy to control.']::text[],'Use lighter dumbbells and a shorter range.','Do it on an incline bench or slow the lowering to three seconds.',320),
('dips','Parallel bar dip','upper','Dip bars','advanced',ARRAY['triceps','chest']::text[],ARRAY['shoulders']::text[],'Lowers and lifts your whole body between two bars.',ARRAY['Hold the bars and lift yourself until your arms are straight.','Lean forward slightly and cross your ankles behind you.','Bend your elbows and lower yourself until your upper arms are about parallel to the floor.','Push back up until your arms are straight.']::text[],ARRAY['Shoulders stay down, away from your ears.','Elbows point back, not out.','Control the way down.']::text[],ARRAY['Dropping too deep and straining the shoulders.','Shrugging the shoulders up.','Swinging the legs.']::text[],'Use an assisted dip machine or do bench dips with your feet on the floor.','Add weight with a belt or pause at the bottom.',330),
('triceps-pushdown','Cable triceps pushdown','upper','Cable machine','beginner',ARRAY['triceps']::text[],ARRAY['forearms']::text[],'Straightens the elbows against a cable to build the back of the upper arm.',ARRAY['Stand facing the cable with the bar set high and hold it with both hands.','Tuck your elbows into your sides.','Push the bar down until your arms are straight.','Let it rise slowly until your forearms are just above parallel to the floor.']::text[],ARRAY['Elbows stay glued to your sides.','Only your forearms move.','Squeeze for a moment at the bottom.']::text[],ARRAY['Leaning over the bar and pushing with body weight.','Elbows drifting forward.','Letting the weight snap back up.']::text[],'Lower the weight.','Use a rope and pull the ends apart at the bottom.',340),
('overhead-triceps-extension','Overhead triceps extension','upper','Dumbbell','beginner',ARRAY['triceps']::text[],ARRAY['shoulders','abs']::text[],'Straightens the arms overhead to work the long part of the triceps.',ARRAY['Hold one dumbbell with both hands and lift it above your head.','Keep your upper arms beside your ears.','Bend your elbows and lower the dumbbell behind your head.','Straighten your arms to lift it back up.']::text[],ARRAY['Elbows point forward and up, not out.','Ribs down: do not arch your back.','Move only at the elbows.']::text[],ARRAY['Elbows flaring wide.','Arching the lower back.','Using a weight you cannot control behind your head.']::text[],'Do it seated with back support and a lighter dumbbell.','Use a heavier dumbbell or do one arm at a time.',350),
('lateral-raise','Dumbbell lateral raise','upper','Dumbbells','beginner',ARRAY['shoulders']::text[],ARRAY['upper_back']::text[],'Lifts the arms out to the sides to build the outer shoulders.',ARRAY['Stand tall with a light dumbbell in each hand at your sides.','Bend your elbows slightly.','Raise your arms out to the sides until they reach shoulder height.','Lower them slowly.']::text[],ARRAY['Lead with your elbows.','Stop at shoulder height.','Take two seconds to lower.']::text[],ARRAY['Swinging the body to lift the weight.','Shrugging the shoulders.','Using dumbbells that are too heavy.']::text[],'Use lighter dumbbells or raise one arm at a time.','Pause for a second at the top.',360),
('face-pull','Cable face pull','upper','Cable machine with rope','beginner',ARRAY['shoulders','upper_back']::text[],ARRAY['biceps']::text[],'Pulls a rope toward your face to strengthen the back of the shoulders.',ARRAY['Set the cable at face height and hold the rope with both hands, thumbs toward you.','Step back until your arms are straight.','Pull the rope toward your face, spreading your hands apart and lifting your elbows high.','Return slowly until your arms are straight.']::text[],ARRAY['Elbows stay higher than your wrists.','Squeeze your shoulder blades together.','Stand tall.']::text[],ARRAY['Leaning back to move the weight.','Pulling to the chest instead of the face.','Using too much weight.']::text[],'Lower the weight or use a resistance band.','Pause for two seconds with the rope at your face.',370),
('seated-cable-row','Seated cable row','upper','Cable machine','beginner',ARRAY['upper_back','lats']::text[],ARRAY['biceps','forearms']::text[],'A seated pull that builds the middle of the back.',ARRAY['Sit with your feet on the footplate and knees slightly bent, holding the handle.','Sit tall with your arms straight.','Pull the handle to your stomach, squeezing your shoulder blades together.','Let your arms straighten slowly.']::text[],ARRAY['Chest up.','Elbows brush past your sides.','Your torso stays almost still.']::text[],ARRAY['Rocking back and forth.','Rounding the back.','Shrugging the shoulders.']::text[],'Lower the weight.','Pause for a second with the handle at your stomach.',380),
('dumbbell-row','One-arm dumbbell row','upper','Dumbbell and bench','beginner',ARRAY['lats','upper_back']::text[],ARRAY['biceps','forearms']::text[],'A row done one side at a time with a hand on a bench for support.',ARRAY['Put one knee and the same-side hand on a bench, with your back flat.','Hold a dumbbell in the other hand with your arm straight down.','Pull the dumbbell up to your hip.','Lower it until your arm is straight, then change sides after your reps.']::text[],ARRAY['Pull your elbow toward your hip.','Shoulders stay square to the floor.','Back flat.']::text[],ARRAY['Twisting the body to lift the weight.','Pulling with the hand instead of the elbow.','Rounding the back.']::text[],'Use a lighter dumbbell.','Use a heavier dumbbell or pause at the top.',390),
('hammer-curl','Hammer curl','upper','Dumbbells','beginner',ARRAY['biceps','forearms']::text[],ARRAY[]::text[],'A curl with the palms facing each other that also works the forearms.',ARRAY['Stand tall with a dumbbell in each hand, palms facing your thighs.','Keep your elbows at your sides.','Curl the dumbbells up toward your shoulders without turning your wrists.','Lower them slowly.']::text[],ARRAY['Thumbs point up the whole time.','Only your forearms move.','Take two seconds to lower.']::text[],ARRAY['Swinging the body.','Elbows drifting forward.','Rushing the reps.']::text[],'Use lighter dumbbells or curl one arm at a time.','Use heavier dumbbells or slow the lowering.',400),
('chin-up','Chin-up','upper','Pull-up bar','intermediate',ARRAY['biceps','lats']::text[],ARRAY['upper_back','forearms']::text[],'A pull-up with the palms facing you, which gives the biceps more work.',ARRAY['Hang from the bar with your hands shoulder width apart, palms facing you.','Pull your shoulders down away from your ears.','Pull until your chin is above the bar.','Lower yourself slowly to a full hang.']::text[],ARRAY['Chest lifts toward the bar.','Legs stay still.','Start every rep from straight arms.']::text[],ARRAY['Kicking to get up.','Stopping short of a full hang.','Craning the neck to reach the bar.']::text[],'Use a resistance band, or jump up and lower slowly.','Add weight with a belt.',410),
('leg-press','Leg press','lower','Leg press machine','beginner',ARRAY['quads','glutes']::text[],ARRAY['hamstrings']::text[],'Pushes a weighted platform with the legs while your back is supported.',ARRAY['Sit in the machine with your feet shoulder width apart on the platform.','Push the platform up and release the safety handles.','Bend your knees and lower the platform until your knees are at about 90 degrees.','Push it back up without locking your knees hard.']::text[],ARRAY['Lower back and hips stay on the pad.','Knees follow the line of your toes.','Push through the whole foot.']::text[],ARRAY['Lowering so far that the hips roll off the pad.','Locking the knees hard at the top.','Knees caving inward.']::text[],'Lower the weight and shorten the range.','Add weight or pause at the bottom.',410),
('leg-extension','Leg extension','lower','Leg extension machine','beginner',ARRAY['quads']::text[],ARRAY[]::text[],'Straightens the knees against a pad to work the front of the thighs.',ARRAY['Sit with your back against the pad and the roller on your lower shins.','Hold the side handles.','Straighten your legs until they are almost fully straight.','Lower the weight slowly.']::text[],ARRAY['Squeeze your thighs at the top.','Take two seconds to lower.','Keep your hips on the seat.']::text[],ARRAY['Kicking the weight up.','Letting it drop.','Lifting the hips off the seat.']::text[],'Lower the weight.','Pause for two seconds at the top or do one leg at a time.',420),
('leg-curl','Lying leg curl','lower','Leg curl machine','beginner',ARRAY['hamstrings']::text[],ARRAY['calves']::text[],'Bends the knees against a pad to work the back of the thighs.',ARRAY['Lie face down with the roller just above your heels.','Hold the handles and keep your hips on the pad.','Curl your heels toward your hips.','Lower the weight slowly until your legs are straight.']::text[],ARRAY['Hips stay down.','Move smoothly.','Take two seconds to lower.']::text[],ARRAY['Lifting the hips to help.','Using momentum.','Cutting the range short.']::text[],'Lower the weight.','Pause at the top or do one leg at a time.',430),
('bulgarian-split-squat','Bulgarian split squat','lower','Bench, dumbbells optional','intermediate',ARRAY['quads','glutes']::text[],ARRAY['hamstrings','abs']::text[],'A single-leg squat with the back foot raised on a bench.',ARRAY['Stand a long step in front of a bench and rest the top of one foot on it.','Stand tall with most of your weight on the front leg.','Bend the front knee and lower your hips until the front thigh is about parallel to the floor.','Push through the front foot to stand, then change legs after your reps.']::text[],ARRAY['Front knee follows the line of your toes.','Torso leans forward only slightly.','Lower straight down.']::text[],ARRAY['Standing too close to the bench.','Front knee caving inward.','Pushing off the back foot.']::text[],'Do a split squat with both feet on the floor.','Hold a dumbbell in each hand.',440),
('hip-thrust','Barbell hip thrust','lower','Barbell and bench','intermediate',ARRAY['glutes']::text[],ARRAY['hamstrings','abs']::text[],'Lifts the hips against a bar with the upper back on a bench.',ARRAY['Sit on the floor with your upper back against a bench and a padded bar over your hips.','Bend your knees and plant your feet hip width apart.','Push through your heels and lift your hips until your thighs and torso form a straight line.','Squeeze your glutes for a second, then lower slowly.']::text[],ARRAY['Chin tucked, ribs down.','Shins vertical at the top.','Pause at the top.']::text[],ARRAY['Arching the lower back at the top.','Feet too far from the hips.','Rushing the reps.']::text[],'Do it without a bar, or do a glute bridge on the floor.','Add weight or do it on one leg.',450),
('step-up','Step-up','lower','Box or step','beginner',ARRAY['quads','glutes']::text[],ARRAY['hamstrings','calves']::text[],'Steps onto a box one leg at a time to build the legs and balance.',ARRAY['Stand facing a box or sturdy step.','Place one whole foot on the box.','Push through that foot and stand up tall on the box.','Step down slowly with the same leg in control, then change legs after your reps.']::text[],ARRAY['Push with the top leg, not the bottom one.','Stand fully upright at the top.','Lower slowly.']::text[],ARRAY['Pushing off the floor leg.','Knee caving inward.','Using a box that is too high.']::text[],'Use a lower step and hold a rail.','Hold dumbbells or use a higher box.',460),
('wall-sit','Wall sit','lower','Wall','beginner',ARRAY['quads']::text[],ARRAY['glutes','calves']::text[],'Holds a seated position against a wall to build leg endurance.',ARRAY['Stand with your back against a wall and your feet about two steps away from it.','Slide down until your thighs are parallel to the floor.','Keep your knees above your ankles and your back flat on the wall.','Hold, breathing steadily, then slide back up.']::text[],ARRAY['Weight in your heels.','Back flat on the wall.','Hands off your thighs.']::text[],ARRAY['Knees going past the toes.','Sliding lower than parallel.','Holding your breath.']::text[],'Slide down only halfway.','Hold for longer or hold a weight at your chest.',470),
('bicycle-crunch','Bicycle crunch','core','Bodyweight','beginner',ARRAY['abs','obliques']::text[],ARRAY['hip_flexors']::text[],'A crunch with a twist and pedalling legs.',ARRAY['Lie on your back with your fingertips behind your ears and knees lifted.','Lift your shoulders off the floor.','Bring one elbow toward the opposite knee while straightening the other leg.','Switch sides in a slow pedalling motion.']::text[],ARRAY['Turn your shoulders, not just your elbows.','Lower back stays on the floor.','Move slowly.']::text[],ARRAY['Pulling on the neck.','Pedalling too fast.','Letting the lower back arch.']::text[],'Keep your feet higher or tap them on the floor between reps.','Slow down and pause on each side.',510),
('leg-raise','Lying leg raise','core','Bodyweight','intermediate',ARRAY['abs']::text[],ARRAY['hip_flexors']::text[],'Lifts straight legs from the floor to work the lower stomach.',ARRAY['Lie on your back with your legs straight and your hands beside your hips.','Press your lower back into the floor.','Lift your legs until they point at the ceiling.','Lower them slowly, stopping just above the floor.']::text[],ARRAY['Lower back stays down.','Legs move together.','Take three seconds to lower.']::text[],ARRAY['Lower back arching off the floor.','Swinging the legs.','Dropping the legs quickly.']::text[],'Bend your knees or lower one leg at a time.','Do it hanging from a bar.',520),
('side-plank','Side plank','core','Bodyweight','beginner',ARRAY['obliques']::text[],ARRAY['abs','shoulders','glutes']::text[],'A hold on one forearm that works the side of the waist.',ARRAY['Lie on your side with your elbow under your shoulder and your feet stacked.','Lift your hips so your body makes one straight line.','Hold, breathing steadily.','Lower, then change sides.']::text[],ARRAY['Hips forward and high.','Top shoulder stacked over the bottom one.','Look straight ahead.']::text[],ARRAY['Hips sagging.','Rolling forward.','Holding your breath.']::text[],'Hold it from your knees.','Lift the top leg or hold for longer.',530),
('dead-bug','Dead bug','core','Bodyweight','beginner',ARRAY['abs']::text[],ARRAY['hip_flexors','obliques']::text[],'Moves opposite arm and leg while the back stays still on the floor.',ARRAY['Lie on your back with your arms pointing at the ceiling and knees bent above your hips.','Press your lower back gently into the floor.','Lower one arm overhead and straighten the opposite leg toward the floor.','Return and repeat on the other side.']::text[],ARRAY['Lower back stays in contact with the floor.','Move slowly.','Breathe out as you reach.']::text[],ARRAY['Lower back arching.','Rushing.','Moving the same-side arm and leg.']::text[],'Move only the legs, or only the arms.','Hold a light weight or pause at full reach.',540),
('bird-dog','Bird dog','core','Bodyweight','beginner',ARRAY['lower_back','glutes']::text[],ARRAY['abs','shoulders']::text[],'Reaches opposite arm and leg from hands and knees to steady the spine.',ARRAY['Start on your hands and knees, hands under shoulders and knees under hips.','Tighten your stomach.','Reach one arm forward and the opposite leg straight back.','Hold for a second, return and change sides.']::text[],ARRAY['Hips stay level.','Reach long, not high.','Look at the floor.']::text[],ARRAY['Arching the lower back.','Hips rotating open.','Rushing.']::text[],'Move only an arm or only a leg.','Hold each reach for five seconds.',550),
('jumping-jack','Jumping jack','full','Bodyweight','beginner',ARRAY['shoulders','calves']::text[],ARRAY['quads','glutes']::text[],'A simple jump that warms up the whole body.',ARRAY['Stand tall with your feet together and arms at your sides.','Jump your feet apart while raising your arms overhead.','Jump your feet back together while lowering your arms.','Keep a steady rhythm.']::text[],ARRAY['Land softly on the balls of your feet.','Knees slightly bent.','Breathe steadily.']::text[],ARRAY['Landing with stiff legs.','Half arm swings.','Going faster than you can control.']::text[],'Step one foot out at a time instead of jumping.','Go faster or keep going for longer.',610),
('thruster','Dumbbell thruster','full','Dumbbells','intermediate',ARRAY['quads','glutes','shoulders']::text[],ARRAY['triceps','abs']::text[],'A squat that flows straight into an overhead press.',ARRAY['Stand with a dumbbell in each hand at shoulder height.','Squat down until your thighs are about parallel to the floor.','Stand up fast and use that drive to press the dumbbells overhead.','Lower them to your shoulders and go straight into the next squat.']::text[],ARRAY['Elbows up in the squat.','Use your legs to start the press.','Tight stomach at the top.']::text[],ARRAY['Heels lifting.','Pressing before standing up.','Arching the back overhead.']::text[],'Use lighter dumbbells or split it into a squat, then a press.','Use heavier dumbbells or a barbell.',620),
('farmer-carry','Farmer carry','full','Dumbbells or kettlebells','beginner',ARRAY['forearms','upper_back']::text[],ARRAY['abs','glutes','calves']::text[],'Walks with a heavy weight in each hand to build grip and posture.',ARRAY['Stand between two weights and pick them up with a flat back.','Stand tall with your shoulders back.','Walk with short, steady steps for your distance or time.','Put the weights down with a flat back.']::text[],ARRAY['Stand as tall as you can.','Shoulders level.','Squeeze the handles.']::text[],ARRAY['Leaning to one side.','Rounding the shoulders.','Taking long, rushed steps.']::text[],'Use lighter weights or walk a shorter distance.','Use heavier weights or carry one side only.',630);

INSERT INTO public.workout_plans (slug,name,level,focus,minutes,summary,sort_order) VALUES
('full-body-starter','Full body starter','beginner','Whole body',35,'Five simple moves that train every major muscle. A good first routine, three times a week with a rest day between.',0),
('home-no-equipment','Home, no equipment','beginner','Whole body',25,'A bodyweight session you can do in a small space with nothing but the floor.',10),
('push-day','Push day','intermediate','Chest, shoulders, triceps',50,'Pressing work for the chest, shoulders and triceps.',20),
('pull-day','Pull day','intermediate','Back and biceps',50,'Pulling work for the back, rear shoulders and biceps.',30),
('leg-day','Leg day','intermediate','Legs and glutes',50,'Squats, hinges and single-leg work for the whole lower body.',40),
('core-15','Core in 15 minutes','beginner','Core',15,'A short session for the stomach and the sides of the waist.',50),
('conditioning-circuit','Conditioning circuit','intermediate','Fitness',20,'Fast whole-body moves done back to back to raise your heart rate.',60);

INSERT INTO public.workout_plan_items (plan_id,exercise_id,position,sets,reps,rest_seconds)
SELECT p.id, e.id, v.position, v.sets, v.reps, v.rest_seconds FROM (VALUES
('full-body-starter','goblet-squat',0,3,'10',60),
('full-body-starter','push-up',1,3,'8',60),
('full-body-starter','dumbbell-row',2,3,'10 each side',60),
('full-body-starter','glute-bridge',3,3,'12',45),
('full-body-starter','plank',4,3,'30 sec',45),
('home-no-equipment','jumping-jack',0,2,'40',30),
('home-no-equipment','lunge',1,3,'10 each leg',45),
('home-no-equipment','push-up',2,3,'8',45),
('home-no-equipment','glute-bridge',3,3,'15',45),
('home-no-equipment','bird-dog',4,3,'8 each side',30),
('home-no-equipment','dead-bug',5,3,'8 each side',30),
('push-day','bench-press',0,4,'8',120),
('push-day','incline-dumbbell-press',1,3,'10',90),
('push-day','shoulder-press',2,3,'10',90),
('push-day','lateral-raise',3,3,'12',60),
('push-day','dips',4,3,'8',90),
('push-day','triceps-pushdown',5,3,'12',60),
('pull-day','deadlift',0,3,'5',150),
('pull-day','pull-up',1,3,'6',120),
('pull-day','bent-over-row',2,3,'8',90),
('pull-day','seated-cable-row',3,3,'10',75),
('pull-day','face-pull',4,3,'15',60),
('pull-day','hammer-curl',5,3,'12',60),
('leg-day','back-squat',0,4,'6',150),
('leg-day','romanian-deadlift',1,3,'8',120),
('leg-day','leg-press',2,3,'10',90),
('leg-day','leg-curl',3,3,'12',60),
('leg-day','bulgarian-split-squat',4,3,'8 each leg',75),
('leg-day','calf-raise',5,3,'15',45),
('core-15','plank',0,3,'30 sec',30),
('core-15','bicycle-crunch',1,3,'16',30),
('core-15','leg-raise',2,3,'10',30),
('core-15','side-plank',3,2,'20 sec each side',30),
('core-15','russian-twist',4,3,'20',30),
('conditioning-circuit','burpee',0,3,'10',45),
('conditioning-circuit','kettlebell-swing',1,3,'15',45),
('conditioning-circuit','mountain-climber',2,3,'30 sec',30),
('conditioning-circuit','thruster',3,3,'10',60),
('conditioning-circuit','jumping-jack',4,3,'40',30)
) AS v(plan_slug,exercise_slug,position,sets,reps,rest_seconds)
JOIN public.workout_plans p ON p.slug = v.plan_slug
JOIN public.exercises e ON e.slug = v.exercise_slug;

INSERT INTO public.foods (slug,name,food_group,diet,serving_label,serving_grams,kcal_100g,protein_100g,carbs_100g,fat_100g,fiber_100g,micros_100g,source_id,source_name,sort_order) VALUES
('cottage-cheese','Cottage cheese, low fat','protein','vegetarian','100 g',100,81.0,10.45,4.76,2.27,0.0,'{"vitamin_a_ug": 68.0, "vitamin_k_ug": 0.0, "sugar_g": 4.0, "calcium_mg": 111.0, "potassium_mg": 125.0, "zinc_mg": 0.51, "saturated_fat_g": 1.235, "folate_ug": 8.0, "vitamin_b12_ug": 0.47, "iron_mg": 0.13, "magnesium_mg": 9.0, "sodium_mg": 308.0, "vitamin_c_mg": 0.0, "vitamin_d_ug": 0.0}'::jsonb,'172182','Cheese, cottage, lowfat, 2% milkfat',100),
('cheddar','Cheddar cheese','protein','vegetarian','1 slice (28 g)',28,410.0,24.25,2.13,33.82,0.0,'{"iron_mg": 0.16, "magnesium_mg": 27.0, "sodium_mg": 644.0, "vitamin_a_ug": 263.0, "vitamin_d_ug": 1.0, "vitamin_c_mg": 0.0, "folate_ug": 27.0, "vitamin_b12_ug": 0.88, "vitamin_k_ug": 2.4, "saturated_fat_g": 19.368, "sugar_g": 0.27, "calcium_mg": 711.0, "potassium_mg": 76.0, "zinc_mg": 3.74}'::jsonb,'170899','Cheese, cheddar, sharp, sliced',101),
('scrambled-egg','Egg, scrambled','protein','egg','100 g',100,149.0,9.99,1.61,10.98,0.0,'{"vitamin_k_ug": 4.0, "sugar_g": 1.39, "vitamin_c_mg": 0.0, "folate_ug": 36.0, "vitamin_b12_ug": 0.76, "iron_mg": 1.31, "magnesium_mg": 11.0, "sodium_mg": 145.0, "vitamin_a_ug": 161.0, "saturated_fat_g": 3.331, "calcium_mg": 66.0, "potassium_mg": 132.0, "zinc_mg": 1.04, "vitamin_d_ug": 1.8}'::jsonb,'172187','Egg, whole, cooked, scrambled',102),
('egg-white','Egg white','protein','egg','1 large egg white (33 g)',33,52.0,10.9,0.73,0.17,0.0,'{"vitamin_c_mg": 0.0, "vitamin_k_ug": 0.0, "sugar_g": 0.71, "folate_ug": 4.0, "vitamin_b12_ug": 0.09, "iron_mg": 0.08, "magnesium_mg": 11.0, "sodium_mg": 166.0, "calcium_mg": 7.0, "potassium_mg": 163.0, "zinc_mg": 0.03, "saturated_fat_g": 0.0, "vitamin_d_ug": 0.0, "vitamin_a_ug": 0.0}'::jsonb,'172183','Egg, white, raw, fresh',103),
('turkey-breast','Turkey breast, roasted','protein','non_vegetarian','100 g',100,147.0,30.13,0.0,2.08,0.0,'{"iron_mg": 0.71, "magnesium_mg": 32.0, "sodium_mg": 99.0, "vitamin_a_ug": 3.0, "vitamin_d_ug": 0.3, "folate_ug": 9.0, "saturated_fat_g": 0.593, "calcium_mg": 9.0, "potassium_mg": 249.0, "zinc_mg": 1.72, "vitamin_b12_ug": 0.39, "vitamin_c_mg": 0.0, "vitamin_k_ug": 0.0, "sugar_g": 0.0}'::jsonb,'171496','Turkey, whole, breast, meat only, cooked, roasted',104),
('lean-beef','Lean beef, minced, cooked','protein','non_vegetarian','100 g',100,217.0,26.11,0.0,11.75,0.0,'{"iron_mg": 2.71, "magnesium_mg": 22.0, "sodium_mg": 68.0, "vitamin_c_mg": 0.0, "vitamin_b12_ug": 2.56, "sugar_g": 0.0, "potassium_mg": 333.0, "zinc_mg": 6.37, "vitamin_k_ug": 1.1, "calcium_mg": 13.0, "folate_ug": 8.0, "vitamin_a_ug": 3.0, "vitamin_d_ug": 0.0, "saturated_fat_g": 4.628}'::jsonb,'174031','Beef, ground, 90% lean meat / 10% fat, patty, cooked, broiled',105),
('tuna','Tuna, canned in water','protein','non_vegetarian','100 g',100,86.0,19.44,0.0,0.96,0.0,'{"sugar_g": 0.0, "vitamin_k_ug": 0.2, "vitamin_a_ug": 17.0, "calcium_mg": 17.0, "potassium_mg": 179.0, "zinc_mg": 0.69, "vitamin_d_ug": 1.2, "vitamin_b12_ug": 2.55, "saturated_fat_g": 0.211, "iron_mg": 1.63, "magnesium_mg": 23.0, "sodium_mg": 247.0, "vitamin_c_mg": 0.0, "folate_ug": 4.0}'::jsonb,'173709','Fish, tuna, light, canned in water, drained solids (Includes foods for USDA''s Food Distribution Program)',106),
('shrimp','Shrimp (prawns), cooked','protein','non_vegetarian','100 g',100,119.0,22.78,1.52,1.7,0.0,'{"saturated_fat_g": 0.521, "iron_mg": 0.32, "magnesium_mg": 37.0, "sodium_mg": 947.0, "vitamin_a_ug": 90.0, "vitamin_d_ug": 0.1, "vitamin_c_mg": 0.0, "folate_ug": 24.0, "vitamin_b12_ug": 1.66, "vitamin_k_ug": 0.4, "sugar_g": 0.0, "calcium_mg": 91.0, "potassium_mg": 170.0, "zinc_mg": 1.63}'::jsonb,'171971','Crustaceans, shrimp, mixed species, cooked, moist heat (may contain additives to retain moisture)',107),
('cod','Cod, cooked','protein','non_vegetarian','100 g',100,105.0,22.83,0.0,0.86,0.0,'{"sugar_g": 0.0, "vitamin_k_ug": 0.1, "vitamin_d_ug": 1.2, "vitamin_a_ug": 14.0, "calcium_mg": 14.0, "potassium_mg": 244.0, "zinc_mg": 0.58, "iron_mg": 0.49, "magnesium_mg": 42.0, "sodium_mg": 78.0, "vitamin_c_mg": 1.0, "folate_ug": 8.0, "vitamin_b12_ug": 1.05, "saturated_fat_g": 0.168}'::jsonb,'171956','Fish, cod, Atlantic, cooked, dry heat',108),
('chicken-thigh','Chicken thigh, roasted','protein','non_vegetarian','100 g',100,179.0,24.76,0.0,8.15,0.0,'{"sodium_mg": 106.0, "iron_mg": 1.13, "vitamin_b12_ug": 0.42, "saturated_fat_g": 2.311, "calcium_mg": 9.0, "potassium_mg": 269.0, "zinc_mg": 1.92, "folate_ug": 5.0, "vitamin_d_ug": 0.2, "vitamin_a_ug": 8.0, "vitamin_c_mg": 0.0, "magnesium_mg": 24.0, "sugar_g": 0.0, "vitamin_k_ug": 3.9}'::jsonb,'172388','Chicken, broilers or fryers, thigh, meat only, cooked, roasted',109),
('tempeh','Tempeh','protein','vegan','100 g',100,192.0,20.29,7.64,10.8,NULL,'{"vitamin_b12_ug": 0.08, "saturated_fat_g": 2.539, "iron_mg": 2.7, "magnesium_mg": 81.0, "sodium_mg": 9.0, "vitamin_c_mg": 0.0, "folate_ug": 24.0, "calcium_mg": 111.0, "potassium_mg": 412.0, "zinc_mg": 1.14, "vitamin_d_ug": 0.0, "vitamin_a_ug": 0.0}'::jsonb,'174272','Tempeh',110),
('black-beans','Black beans, boiled','protein','vegan','100 g',100,132.0,8.86,23.71,0.54,8.7,'{"vitamin_a_ug": 0.0, "vitamin_d_ug": 0.0, "sugar_g": 0.32, "vitamin_k_ug": 3.3, "calcium_mg": 27.0, "potassium_mg": 355.0, "zinc_mg": 1.12, "iron_mg": 2.1, "magnesium_mg": 70.0, "sodium_mg": 1.0, "saturated_fat_g": 0.139, "vitamin_c_mg": 0.0, "folate_ug": 149.0, "vitamin_b12_ug": 0.0}'::jsonb,'173735','Beans, black, mature seeds, cooked, boiled, without salt',111),
('edamame','Edamame','protein','vegan','100 g',100,121.0,11.91,8.91,5.2,5.2,'{"vitamin_c_mg": 6.1, "folate_ug": 311.0, "vitamin_k_ug": 26.7, "saturated_fat_g": 0.62, "iron_mg": 2.27, "magnesium_mg": 64.0, "sodium_mg": 6.0, "calcium_mg": 63.0, "potassium_mg": 436.0, "zinc_mg": 1.37, "sugar_g": 2.18, "vitamin_a_ug": 15.0, "vitamin_d_ug": 0.0, "vitamin_b12_ug": 0.0}'::jsonb,'168411','Edamame, frozen, prepared',112),
('skim-milk','Milk, skimmed','protein','vegetarian','1 cup (245 g)',245,34.0,3.37,4.96,0.08,0.0,'{"magnesium_mg": 11.0, "sodium_mg": 42.0, "potassium_mg": 156.0, "zinc_mg": 0.42, "vitamin_c_mg": 0.0, "vitamin_d_ug": 1.2, "vitamin_a_ug": 61.0, "saturated_fat_g": 0.056, "vitamin_k_ug": 0.0, "folate_ug": 5.0, "sugar_g": 5.09, "calcium_mg": 122.0, "vitamin_b12_ug": 0.5, "iron_mg": 0.03}'::jsonb,'171269','Milk, nonfat, fluid, with added vitamin A and vitamin D (fat free or skim)',113),
('soy-milk','Soy milk, unsweetened style','protein','vegan','1 cup (243 g)',243,54.0,3.27,6.28,1.75,0.6,'{"vitamin_d_ug": 0.0, "vitamin_k_ug": 3.0, "sugar_g": 3.99, "calcium_mg": 25.0, "potassium_mg": 118.0, "zinc_mg": 0.12, "saturated_fat_g": 0.205, "vitamin_c_mg": 0.0, "folate_ug": 18.0, "vitamin_b12_ug": 0.0, "iron_mg": 0.64, "magnesium_mg": 25.0, "sodium_mg": 51.0, "vitamin_a_ug": 0.0}'::jsonb,'172446','Soymilk, original and vanilla, unfortified',114),
('hummus','Hummus','protein','vegan','2 tablespoons (30 g)',30,237.0,7.78,15.0,17.82,5.5,'{"vitamin_d_ug": 0.0, "vitamin_b12_ug": 0.0, "vitamin_c_mg": 0.0, "folate_ug": 48.0, "vitamin_k_ug": 22.8, "saturated_fat_g": 2.562, "iron_mg": 2.54, "magnesium_mg": 75.0, "sodium_mg": 426.0, "vitamin_a_ug": 1.0, "sugar_g": 0.62, "calcium_mg": 47.0, "potassium_mg": 312.0, "zinc_mg": 1.44}'::jsonb,'174289','Hummus, commercial',115),
('quinoa','Quinoa, cooked','carbs','vegan','100 g',100,120.0,4.4,21.3,1.92,2.8,'{"folate_ug": 42.0, "iron_mg": 1.49, "magnesium_mg": 64.0, "sodium_mg": 7.0, "calcium_mg": 17.0, "potassium_mg": 172.0, "zinc_mg": 1.09, "vitamin_a_ug": 0.0, "vitamin_b12_ug": 0.0, "vitamin_c_mg": 0.0, "vitamin_k_ug": 0.0, "saturated_fat_g": 0.231, "vitamin_d_ug": 0.0, "sugar_g": 0.87}'::jsonb,'168917','Quinoa, cooked',116),
('pasta','Pasta, cooked','carbs','vegan','100 g',100,158.0,5.8,30.86,0.93,1.8,'{"sugar_g": 0.56, "calcium_mg": 7.0, "potassium_mg": 44.0, "zinc_mg": 0.51, "vitamin_a_ug": 0.0, "iron_mg": 1.28, "magnesium_mg": 18.0, "saturated_fat_g": 0.176, "vitamin_c_mg": 0.0, "vitamin_b12_ug": 0.0, "sodium_mg": 1.0, "folate_ug": 73.0, "vitamin_k_ug": 0.0, "vitamin_d_ug": 0.0}'::jsonb,'169737','Pasta, cooked, enriched, without added salt',117),
('sweet-corn','Sweet corn, boiled','carbs','vegan','100 g',100,96.0,3.41,20.98,1.5,2.4,'{"sugar_g": 4.54, "calcium_mg": 3.0, "potassium_mg": 218.0, "zinc_mg": 0.62, "vitamin_c_mg": 5.5, "vitamin_a_ug": 13.0, "iron_mg": 0.45, "magnesium_mg": 26.0, "sodium_mg": 1.0, "folate_ug": 23.0, "saturated_fat_g": 0.197, "vitamin_k_ug": 0.4, "vitamin_b12_ug": 0.0, "vitamin_d_ug": 0.0}'::jsonb,'169999','Corn, sweet, yellow, cooked, boiled, drained, without salt',118),
('white-bread','White bread','carbs','vegan','30 g',30,266.0,8.85,49.42,3.33,2.7,'{"vitamin_k_ug": 0.2, "saturated_fat_g": 0.698, "vitamin_a_ug": 0.0, "sugar_g": 5.67, "calcium_mg": 144.0, "potassium_mg": 126.0, "zinc_mg": 0.74, "iron_mg": 3.61, "magnesium_mg": 23.0, "sodium_mg": 490.0, "vitamin_d_ug": 0.0, "folate_ug": 111.0, "vitamin_b12_ug": 0.0, "vitamin_c_mg": 0.0}'::jsonb,'174924','Bread, white, commercially prepared (includes soft bread crumbs)',119),
('porridge','Oat porridge, cooked with water','carbs','vegan','100 g',100,71.0,2.54,12.0,1.52,1.7,'{"vitamin_a_ug": 0.0, "vitamin_c_mg": 0.0, "folate_ug": 6.0, "vitamin_b12_ug": 0.0, "iron_mg": 0.9, "magnesium_mg": 27.0, "sodium_mg": 4.0, "vitamin_k_ug": 0.3, "sugar_g": 0.27, "calcium_mg": 9.0, "potassium_mg": 70.0, "zinc_mg": 1.0, "vitamin_d_ug": 0.0, "saturated_fat_g": 0.31}'::jsonb,'173905','Cereals, oats, regular and quick, unenriched, cooked with water (includes boiling and microwaving), without salt',120),
('millet','Millet, cooked','carbs','vegan','100 g',100,119.0,3.51,23.67,1.0,1.3,'{"vitamin_k_ug": 0.3, "sugar_g": 0.13, "vitamin_a_ug": 0.0, "iron_mg": 0.63, "magnesium_mg": 44.0, "sodium_mg": 2.0, "saturated_fat_g": 0.172, "vitamin_c_mg": 0.0, "folate_ug": 19.0, "vitamin_b12_ug": 0.0, "calcium_mg": 3.0, "potassium_mg": 62.0, "zinc_mg": 0.91, "vitamin_d_ug": 0.0}'::jsonb,'168871','Millet, cooked',121),
('honey','Honey','carbs','vegetarian','1 tablespoon (21 g)',21,304.0,0.3,82.4,0.0,0.2,'{"saturated_fat_g": 0.0, "iron_mg": 0.42, "magnesium_mg": 2.0, "sodium_mg": 4.0, "vitamin_c_mg": 0.5, "folate_ug": 2.0, "vitamin_b12_ug": 0.0, "calcium_mg": 6.0, "potassium_mg": 52.0, "zinc_mg": 0.22, "sugar_g": 82.12, "vitamin_k_ug": 0.0, "vitamin_d_ug": 0.0, "vitamin_a_ug": 0.0}'::jsonb,'169640','Honey',122),
('dates','Dates, medjool','fruit','vegan','1 date (24 g)',24,277.0,1.81,74.97,0.15,6.7,'{"sugar_g": 66.47, "calcium_mg": 64.0, "potassium_mg": 696.0, "zinc_mg": 0.44, "iron_mg": 0.9, "magnesium_mg": 54.0, "sodium_mg": 1.0, "vitamin_a_ug": 7.0, "vitamin_c_mg": 0.0, "folate_ug": 15.0, "vitamin_k_ug": 2.7, "vitamin_d_ug": 0.0}'::jsonb,'168191','Dates, medjool',123),
('grapes','Grapes','fruit','vegan','100 g',100,69.0,0.72,18.1,0.16,0.9,'{"sugar_g": 15.48, "calcium_mg": 10.0, "potassium_mg": 191.0, "folate_ug": 2.0, "vitamin_k_ug": 14.6, "vitamin_a_ug": 3.0, "iron_mg": 0.36, "magnesium_mg": 7.0, "sodium_mg": 2.0, "zinc_mg": 0.07, "saturated_fat_g": 0.054, "vitamin_c_mg": 3.2, "vitamin_b12_ug": 0.0, "vitamin_d_ug": 0.0}'::jsonb,'174683','Grapes, red or green (European type, such as Thompson seedless), raw',124),
('strawberries','Strawberries','fruit','vegan','100 g',100,32.0,0.67,7.68,0.3,2.0,'{"vitamin_k_ug": 2.2, "zinc_mg": 0.14, "magnesium_mg": 13.0, "vitamin_c_mg": 58.8, "folate_ug": 24.0, "sodium_mg": 1.0, "potassium_mg": 153.0, "sugar_g": 4.89, "calcium_mg": 16.0, "saturated_fat_g": 0.015, "iron_mg": 0.41, "vitamin_a_ug": 1.0, "vitamin_b12_ug": 0.0, "vitamin_d_ug": 0.0}'::jsonb,'167762','Strawberries, raw',125),
('blueberries','Blueberries','fruit','vegan','100 g',100,57.0,0.74,14.49,0.33,2.4,'{"potassium_mg": 77.0, "sodium_mg": 1.0, "vitamin_c_mg": 9.7, "vitamin_b12_ug": 0.0, "zinc_mg": 0.16, "sugar_g": 9.96, "calcium_mg": 6.0, "saturated_fat_g": 0.028, "vitamin_k_ug": 19.3, "folate_ug": 6.0, "iron_mg": 0.28, "magnesium_mg": 6.0, "vitamin_a_ug": 3.0, "vitamin_d_ug": 0.0}'::jsonb,'171711','Blueberries, raw',126),
('watermelon','Watermelon','fruit','vegan','100 g',100,30.0,0.61,7.55,0.15,0.4,'{"iron_mg": 0.24, "magnesium_mg": 10.0, "vitamin_a_ug": 28.0, "vitamin_c_mg": 8.1, "folate_ug": 3.0, "vitamin_k_ug": 0.1, "sugar_g": 6.2, "calcium_mg": 7.0, "zinc_mg": 0.1, "saturated_fat_g": 0.016, "potassium_mg": 112.0, "sodium_mg": 1.0, "vitamin_b12_ug": 0.0, "vitamin_d_ug": 0.0}'::jsonb,'167765','Watermelon, raw',127),
('papaya','Papaya','fruit','vegan','100 g',100,43.0,0.47,10.82,0.26,1.7,'{"vitamin_k_ug": 2.6, "iron_mg": 0.25, "magnesium_mg": 21.0, "sodium_mg": 8.0, "vitamin_c_mg": 60.9, "folate_ug": 37.0, "vitamin_a_ug": 47.0, "sugar_g": 7.82, "calcium_mg": 20.0, "potassium_mg": 182.0, "zinc_mg": 0.08, "vitamin_b12_ug": 0.0, "saturated_fat_g": 0.081, "vitamin_d_ug": 0.0}'::jsonb,'169926','Papayas, raw',128),
('pineapple','Pineapple','fruit','vegan','100 g',100,50.0,0.54,13.12,0.12,1.4,'{"vitamin_k_ug": 0.7, "vitamin_c_mg": 47.8, "folate_ug": 18.0, "vitamin_a_ug": 3.0, "iron_mg": 0.29, "magnesium_mg": 12.0, "sodium_mg": 1.0, "sugar_g": 9.85, "calcium_mg": 13.0, "potassium_mg": 109.0, "zinc_mg": 0.12, "saturated_fat_g": 0.009, "vitamin_b12_ug": 0.0, "vitamin_d_ug": 0.0}'::jsonb,'169124','Pineapple, raw, all varieties',129),
('pomegranate','Pomegranate','fruit','vegan','100 g',100,83.0,1.67,18.7,1.17,4.0,'{"saturated_fat_g": 0.12, "iron_mg": 0.3, "magnesium_mg": 12.0, "sodium_mg": 3.0, "vitamin_c_mg": 10.2, "folate_ug": 38.0, "vitamin_k_ug": 16.4, "sugar_g": 13.67, "calcium_mg": 10.0, "potassium_mg": 236.0, "zinc_mg": 0.35, "vitamin_a_ug": 0.0, "vitamin_b12_ug": 0.0, "vitamin_d_ug": 0.0}'::jsonb,'169134','Pomegranates, raw',130),
('guava','Guava','fruit','vegan','100 g',100,68.0,2.55,14.32,0.95,5.4,'{"saturated_fat_g": 0.272, "vitamin_k_ug": 2.6, "vitamin_a_ug": 31.0, "sugar_g": 8.92, "vitamin_b12_ug": 0.0, "vitamin_c_mg": 228.3, "folate_ug": 49.0, "iron_mg": 0.26, "magnesium_mg": 22.0, "sodium_mg": 2.0, "calcium_mg": 18.0, "potassium_mg": 417.0, "zinc_mg": 0.23, "vitamin_d_ug": 0.0}'::jsonb,'173044','Guavas, common, raw',131),
('kiwi','Kiwi fruit','fruit','vegan','100 g',100,61.0,1.14,14.66,0.52,3.0,'{"vitamin_k_ug": 40.3, "iron_mg": 0.31, "magnesium_mg": 17.0, "vitamin_a_ug": 4.0, "vitamin_c_mg": 92.7, "folate_ug": 25.0, "sugar_g": 8.99, "calcium_mg": 34.0, "potassium_mg": 312.0, "zinc_mg": 0.14, "sodium_mg": 3.0, "saturated_fat_g": 0.029, "vitamin_b12_ug": 0.0, "vitamin_d_ug": 0.0}'::jsonb,'168153','Kiwifruit, green, raw',132),
('pear','Pear','fruit','vegan','100 g',100,57.0,0.36,15.23,0.14,3.1,'{"magnesium_mg": 7.0, "vitamin_a_ug": 1.0, "calcium_mg": 9.0, "zinc_mg": 0.1, "vitamin_b12_ug": 0.0, "potassium_mg": 116.0, "sugar_g": 9.75, "saturated_fat_g": 0.022, "vitamin_c_mg": 4.3, "iron_mg": 0.18, "vitamin_k_ug": 4.4, "vitamin_d_ug": 0.0, "folate_ug": 7.0, "sodium_mg": 1.0}'::jsonb,'169118','Pears, raw',133),
('peach','Peach','fruit','vegan','100 g',100,39.0,0.91,9.54,0.25,1.5,'{"saturated_fat_g": 0.019, "potassium_mg": 190.0, "sodium_mg": 0.0, "vitamin_d_ug": 0.0, "vitamin_c_mg": 6.6, "folate_ug": 4.0, "vitamin_b12_ug": 0.0, "vitamin_k_ug": 2.6, "iron_mg": 0.25, "magnesium_mg": 9.0, "vitamin_a_ug": 16.0, "sugar_g": 8.39, "calcium_mg": 6.0, "zinc_mg": 0.17}'::jsonb,'169928','Peaches, yellow, raw',134),
('avocado','Avocado','fats','vegan','100 g',100,160.0,2.0,8.53,14.66,6.7,'{"vitamin_c_mg": 10.0, "vitamin_a_ug": 7.0, "iron_mg": 0.55, "magnesium_mg": 29.0, "sodium_mg": 7.0, "vitamin_k_ug": 21.0, "sugar_g": 0.66, "calcium_mg": 12.0, "potassium_mg": 485.0, "zinc_mg": 0.64, "folate_ug": 81.0, "vitamin_b12_ug": 0.0, "saturated_fat_g": 2.126, "vitamin_d_ug": 0.0}'::jsonb,'171705','Avocados, raw, all commercial varieties',135),
('cashews','Cashews','fats','vegan','28 g (a handful)',28,553.0,18.22,30.19,43.85,3.3,'{"vitamin_c_mg": 0.5, "iron_mg": 6.68, "magnesium_mg": 292.0, "sodium_mg": 12.0, "calcium_mg": 37.0, "potassium_mg": 660.0, "zinc_mg": 5.78, "vitamin_d_ug": 0.0, "saturated_fat_g": 7.783, "vitamin_a_ug": 0.0, "folate_ug": 25.0, "vitamin_b12_ug": 0.0, "vitamin_k_ug": 34.1, "sugar_g": 5.91}'::jsonb,'170162','Nuts, cashew nuts, raw',136),
('pistachios','Pistachios','fats','vegan','28 g (a handful)',28,560.0,20.16,27.17,45.32,10.6,'{"folate_ug": 51.0, "potassium_mg": 1025.0, "iron_mg": 3.92, "sodium_mg": 1.0, "vitamin_d_ug": 0.0, "vitamin_c_mg": 5.6, "sugar_g": 7.66, "calcium_mg": 105.0, "saturated_fat_g": 5.907, "vitamin_a_ug": 26.0, "zinc_mg": 2.2, "magnesium_mg": 121.0, "vitamin_b12_ug": 0.0}'::jsonb,'170184','Nuts, pistachio nuts, raw',137),
('chia-seeds','Chia seeds','fats','vegan','28 g',28,486.0,16.54,42.12,30.74,34.4,'{"iron_mg": 7.72, "magnesium_mg": 335.0, "sodium_mg": 16.0, "vitamin_c_mg": 1.6, "folate_ug": 49.0, "saturated_fat_g": 3.33, "potassium_mg": 407.0, "zinc_mg": 4.58, "calcium_mg": 631.0, "vitamin_b12_ug": 0.0}'::jsonb,'170554','Seeds, chia seeds, dried',138),
('flaxseed','Flaxseed','fats','vegan','10 g',10,534.0,18.29,28.88,42.16,27.3,'{"calcium_mg": 255.0, "potassium_mg": 813.0, "zinc_mg": 4.34, "vitamin_a_ug": 0.0, "iron_mg": 5.73, "magnesium_mg": 392.0, "sodium_mg": 30.0, "vitamin_c_mg": 0.6, "folate_ug": 87.0, "vitamin_b12_ug": 0.0, "vitamin_k_ug": 4.3, "vitamin_d_ug": 0.0, "sugar_g": 1.55, "saturated_fat_g": 3.663}'::jsonb,'169414','Seeds, flaxseed',139),
('sunflower-seeds','Sunflower seeds','fats','vegan','28 g (a handful)',28,584.0,20.78,20.0,51.46,8.6,'{"vitamin_d_ug": 0.0, "saturated_fat_g": 4.455, "iron_mg": 5.25, "magnesium_mg": 325.0, "sodium_mg": 9.0, "vitamin_k_ug": 0.0, "sugar_g": 2.62, "calcium_mg": 78.0, "potassium_mg": 645.0, "zinc_mg": 5.0, "folate_ug": 227.0, "vitamin_b12_ug": 0.0, "vitamin_c_mg": 1.4, "vitamin_a_ug": 3.0}'::jsonb,'170562','Seeds, sunflower seed kernels, dried',140),
('butter','Butter, salted','fats','vegetarian','1 teaspoon (5 g)',5,717.0,0.85,0.06,81.11,0.0,'{"iron_mg": 0.02, "magnesium_mg": 2.0, "vitamin_b12_ug": 0.17, "potassium_mg": 24.0, "zinc_mg": 0.09, "sodium_mg": 643.0, "folate_ug": 3.0, "saturated_fat_g": 51.368, "vitamin_k_ug": 7.0, "vitamin_a_ug": 684.0, "vitamin_d_ug": 0.0, "vitamin_c_mg": 0.0, "sugar_g": 0.06, "calcium_mg": 24.0}'::jsonb,'173410','Butter, salted',141),
('dark-chocolate','Dark chocolate, 70-85% cocoa','fats','vegetarian','28 g',28,598.0,7.79,45.9,42.63,10.9,'{"vitamin_a_ug": 2.0, "sugar_g": 23.99, "calcium_mg": 73.0, "potassium_mg": 715.0, "zinc_mg": 3.31, "saturated_fat_g": 24.489, "vitamin_b12_ug": 0.28, "vitamin_k_ug": 7.3, "iron_mg": 11.9, "magnesium_mg": 228.0, "sodium_mg": 20.0}'::jsonb,'170273','Chocolate, dark, 70-85% cacao solids',142),
('cauliflower','Cauliflower, raw','vegetables','vegan','100 g',100,25.0,1.92,4.97,0.28,2.0,'{"vitamin_a_ug": 0.0, "saturated_fat_g": 0.13, "folate_ug": 57.0, "vitamin_b12_ug": 0.0, "vitamin_k_ug": 15.5, "vitamin_d_ug": 0.0, "sugar_g": 1.91, "iron_mg": 0.42, "magnesium_mg": 15.0, "sodium_mg": 30.0, "vitamin_c_mg": 48.2, "calcium_mg": 22.0, "potassium_mg": 299.0, "zinc_mg": 0.27}'::jsonb,'169986','Cauliflower, raw',143),
('cabbage','Cabbage, raw','vegetables','vegan','100 g',100,25.0,1.28,5.8,0.1,2.5,'{"sugar_g": 3.2, "calcium_mg": 40.0, "potassium_mg": 170.0, "zinc_mg": 0.18, "vitamin_c_mg": 36.6, "vitamin_a_ug": 5.0, "iron_mg": 0.47, "magnesium_mg": 12.0, "sodium_mg": 18.0, "vitamin_k_ug": 76.0, "folate_ug": 43.0, "saturated_fat_g": 0.034, "vitamin_b12_ug": 0.0, "vitamin_d_ug": 0.0}'::jsonb,'169975','Cabbage, raw',144),
('onion','Onion, raw','vegetables','vegan','100 g',100,40.0,1.1,9.34,0.1,1.7,'{"sugar_g": 4.24, "calcium_mg": 23.0, "potassium_mg": 146.0, "zinc_mg": 0.17, "vitamin_c_mg": 7.4, "folate_ug": 19.0, "vitamin_k_ug": 0.4, "saturated_fat_g": 0.042, "iron_mg": 0.21, "magnesium_mg": 10.0, "sodium_mg": 4.0, "vitamin_a_ug": 0.0, "vitamin_b12_ug": 0.0, "vitamin_d_ug": 0.0}'::jsonb,'170000','Onions, raw',145),
('red-pepper','Red bell pepper, raw','vegetables','vegan','100 g',100,26.0,0.99,6.03,0.3,2.1,'{"folate_ug": 46.0, "saturated_fat_g": 0.059, "vitamin_c_mg": 127.7, "sodium_mg": 4.0, "vitamin_a_ug": 157.0, "sugar_g": 4.2, "vitamin_k_ug": 4.9, "iron_mg": 0.43, "magnesium_mg": 12.0, "vitamin_b12_ug": 0.0, "calcium_mg": 7.0, "potassium_mg": 211.0, "zinc_mg": 0.25, "vitamin_d_ug": 0.0}'::jsonb,'170108','Peppers, sweet, red, raw',146),
('mushrooms','Mushrooms, raw','vegetables','vegan','100 g',100,22.0,3.09,3.26,0.34,1.0,'{"sugar_g": 1.98, "saturated_fat_g": 0.05, "vitamin_b12_ug": 0.04, "calcium_mg": 3.0, "potassium_mg": 318.0, "zinc_mg": 0.52, "vitamin_k_ug": 0.0, "vitamin_c_mg": 2.1, "iron_mg": 0.5, "magnesium_mg": 9.0, "sodium_mg": 5.0, "folate_ug": 17.0, "vitamin_a_ug": 0.0, "vitamin_d_ug": 0.2}'::jsonb,'169251','Mushrooms, white, raw',147),
('okra','Okra (bhindi), raw','vegetables','vegan','100 g',100,33.0,1.93,7.45,0.19,3.2,'{"saturated_fat_g": 0.026, "vitamin_b12_ug": 0.0, "vitamin_k_ug": 31.3, "folate_ug": 60.0, "vitamin_c_mg": 23.0, "vitamin_a_ug": 36.0, "iron_mg": 0.62, "magnesium_mg": 57.0, "sodium_mg": 7.0, "sugar_g": 1.48, "calcium_mg": 82.0, "potassium_mg": 299.0, "zinc_mg": 0.58, "vitamin_d_ug": 0.0}'::jsonb,'169260','Okra, raw',148),
('eggplant','Eggplant (brinjal), raw','vegetables','vegan','100 g',100,25.0,0.98,5.88,0.18,3.0,'{"vitamin_c_mg": 2.2, "vitamin_k_ug": 3.5, "folate_ug": 22.0, "vitamin_a_ug": 1.0, "saturated_fat_g": 0.034, "vitamin_b12_ug": 0.0, "sugar_g": 3.53, "calcium_mg": 9.0, "potassium_mg": 229.0, "zinc_mg": 0.16, "iron_mg": 0.23, "magnesium_mg": 14.0, "sodium_mg": 2.0, "vitamin_d_ug": 0.0}'::jsonb,'169228','Eggplant, raw',149),
('romaine','Romaine lettuce','vegetables','vegan','100 g',100,17.0,1.23,3.29,0.3,2.1,'{"vitamin_a_ug": 436.0, "saturated_fat_g": 0.039, "sodium_mg": 8.0, "vitamin_c_mg": 4.0, "folate_ug": 136.0, "vitamin_b12_ug": 0.0, "vitamin_d_ug": 0.0, "sugar_g": 1.19, "calcium_mg": 33.0, "potassium_mg": 247.0, "zinc_mg": 0.23, "vitamin_k_ug": 102.5, "iron_mg": 0.97, "magnesium_mg": 14.0}'::jsonb,'169247','Lettuce, cos or romaine, raw',150),
('green-beans','Green beans, raw','vegetables','vegan','100 g',100,31.0,1.83,6.97,0.22,2.7,'{"sugar_g": 3.26, "calcium_mg": 37.0, "potassium_mg": 211.0, "zinc_mg": 0.24, "vitamin_c_mg": 12.2, "folate_ug": 33.0, "iron_mg": 1.03, "magnesium_mg": 25.0, "sodium_mg": 6.0, "vitamin_a_ug": 35.0, "vitamin_b12_ug": 0.0, "vitamin_k_ug": 43.0, "saturated_fat_g": 0.05, "vitamin_d_ug": 0.0}'::jsonb,'169961','Beans, snap, green, raw',151),
('zucchini','Zucchini, raw','vegetables','vegan','100 g',100,17.0,1.21,3.11,0.32,1.0,'{"sugar_g": 2.5, "calcium_mg": 16.0, "potassium_mg": 261.0, "zinc_mg": 0.32, "iron_mg": 0.37, "magnesium_mg": 18.0, "sodium_mg": 8.0, "vitamin_c_mg": 17.9, "folate_ug": 24.0, "vitamin_a_ug": 10.0, "saturated_fat_g": 0.084, "vitamin_b12_ug": 0.0, "vitamin_k_ug": 4.3, "vitamin_d_ug": 0.0}'::jsonb,'169291','Squash, summer, zucchini, includes skin, raw',152),
('kale','Kale, raw','vegetables','vegan','100 g',100,35.0,2.92,4.42,1.49,4.1,'{"vitamin_b12_ug": 0.0, "saturated_fat_g": 0.178, "vitamin_a_ug": 241.0, "vitamin_k_ug": 389.6, "vitamin_c_mg": 93.4, "folate_ug": 62.0, "iron_mg": 1.6, "magnesium_mg": 33.0, "sodium_mg": 53.0, "sugar_g": 0.99, "calcium_mg": 254.0, "potassium_mg": 348.0, "zinc_mg": 0.39, "vitamin_d_ug": 0.0}'::jsonb,'168421','Kale, raw',153),
('pumpkin','Pumpkin, raw','vegetables','vegan','100 g',100,26.0,1.0,6.5,0.1,0.5,'{"vitamin_k_ug": 1.1, "vitamin_a_ug": 426.0, "sugar_g": 2.76, "calcium_mg": 21.0, "potassium_mg": 340.0, "zinc_mg": 0.32, "iron_mg": 0.8, "magnesium_mg": 12.0, "sodium_mg": 1.0, "vitamin_c_mg": 9.0, "folate_ug": 16.0, "vitamin_b12_ug": 0.0, "saturated_fat_g": 0.052, "vitamin_d_ug": 0.0}'::jsonb,'168448','Pumpkin, raw',154),
('green-peas','Green peas, boiled','vegetables','vegan','100 g',100,84.0,5.36,15.63,0.22,5.5,'{"sugar_g": 5.93, "vitamin_a_ug": 40.0, "calcium_mg": 27.0, "potassium_mg": 271.0, "zinc_mg": 1.19, "saturated_fat_g": 0.039, "vitamin_c_mg": 14.2, "folate_ug": 63.0, "vitamin_b12_ug": 0.0, "iron_mg": 1.54, "magnesium_mg": 39.0, "sodium_mg": 3.0, "vitamin_k_ug": 25.9, "vitamin_d_ug": 0.0}'::jsonb,'170420','Peas, green, cooked, boiled, drained, without salt',155);

UPDATE public.foods f SET micros_100g = f.micros_100g || v.extra FROM (VALUES
('egg','{"sodium_mg": 124.0, "sugar_g": 1.12, "saturated_fat_g": 3.267}'::jsonb),
('chicken-breast','{"sodium_mg": 74.0, "sugar_g": 0.0, "saturated_fat_g": 1.01}'::jsonb),
('salmon','{"sodium_mg": 61.0, "sugar_g": 0.0, "saturated_fat_g": 2.397}'::jsonb),
('tofu','{"sodium_mg": 14.0, "saturated_fat_g": 1.261}'::jsonb),
('milk','{"sodium_mg": 43.0, "sugar_g": 5.05, "saturated_fat_g": 1.865}'::jsonb),
('greek-yogurt','{"sodium_mg": 35.0, "sugar_g": 4.0, "saturated_fat_g": 2.395}'::jsonb),
('curd','{"sodium_mg": 46.0, "sugar_g": 4.66, "saturated_fat_g": 2.096}'::jsonb),
('lentils','{"sodium_mg": 2.0, "sugar_g": 1.8, "saturated_fat_g": 0.053}'::jsonb),
('chickpeas','{"sodium_mg": 7.0, "sugar_g": 4.8, "saturated_fat_g": 0.269}'::jsonb),
('kidney-beans','{"sodium_mg": 2.0, "sugar_g": 0.32, "saturated_fat_g": 0.072}'::jsonb),
('mung-beans','{"sodium_mg": 2.0, "sugar_g": 2.0, "saturated_fat_g": 0.116}'::jsonb),
('soybeans','{"sodium_mg": 237.0, "sugar_g": 2.36, "saturated_fat_g": 1.297}'::jsonb),
('peanut-butter','{"sodium_mg": 426.0, "sugar_g": 10.49, "saturated_fat_g": 10.325}'::jsonb),
('oats','{"sodium_mg": 2.0, "saturated_fat_g": 1.217}'::jsonb),
('white-rice','{"sodium_mg": 1.0, "sugar_g": 0.05, "saturated_fat_g": 0.077}'::jsonb),
('brown-rice','{"sodium_mg": 4.0, "sugar_g": 0.24, "saturated_fat_g": 0.26}'::jsonb),
('chapati','{"sodium_mg": 409.0, "sugar_g": 2.72, "saturated_fat_g": 1.953}'::jsonb),
('whole-wheat-bread','{"sodium_mg": 455.0, "sugar_g": 4.34, "saturated_fat_g": 0.722}'::jsonb),
('sweet-potato','{"sodium_mg": 36.0, "sugar_g": 6.48, "saturated_fat_g": 0.052}'::jsonb),
('potato','{"sodium_mg": 4.0, "sugar_g": 0.91, "saturated_fat_g": 0.026}'::jsonb),
('banana','{"sodium_mg": 1.0, "sugar_g": 12.23, "saturated_fat_g": 0.112}'::jsonb),
('apple','{"sodium_mg": 1.0, "sugar_g": 10.39, "saturated_fat_g": 0.028}'::jsonb),
('orange','{"sodium_mg": 0.0, "sugar_g": 9.35, "saturated_fat_g": 0.015}'::jsonb),
('mango','{"sodium_mg": 1.0, "sugar_g": 13.66, "saturated_fat_g": 0.092}'::jsonb),
('almonds','{"sodium_mg": 1.0, "sugar_g": 4.35, "saturated_fat_g": 3.802}'::jsonb),
('walnuts','{"sodium_mg": 2.0, "sugar_g": 2.61, "saturated_fat_g": 6.126}'::jsonb),
('peanuts','{"sodium_mg": 6.0, "sugar_g": 4.9, "saturated_fat_g": 7.723}'::jsonb),
('pumpkin-seeds','{"sodium_mg": 7.0, "sugar_g": 1.4, "saturated_fat_g": 8.659}'::jsonb),
('olive-oil','{"sodium_mg": 2.0, "sugar_g": 0.0, "saturated_fat_g": 13.808}'::jsonb),
('ghee','{"sodium_mg": 0.0, "sugar_g": 0.0, "saturated_fat_g": 60.0}'::jsonb),
('spinach','{"sodium_mg": 79.0, "sugar_g": 0.42, "saturated_fat_g": 0.063}'::jsonb),
('broccoli','{"sodium_mg": 33.0, "sugar_g": 1.7, "saturated_fat_g": 0.114}'::jsonb),
('carrot','{"sodium_mg": 69.0, "sugar_g": 4.74, "saturated_fat_g": 0.032}'::jsonb),
('cucumber','{"sodium_mg": 2.0, "sugar_g": 1.67, "saturated_fat_g": 0.037}'::jsonb),
('beetroot','{"sodium_mg": 78.0, "sugar_g": 6.76, "saturated_fat_g": 0.027}'::jsonb),
('tomato','{"sodium_mg": 5.0, "sugar_g": 2.63, "saturated_fat_g": 0.028}'::jsonb)
) AS v(slug,extra) WHERE f.slug = v.slug;
