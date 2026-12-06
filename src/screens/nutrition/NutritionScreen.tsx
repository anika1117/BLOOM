import { useEffect, useMemo, useState, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useNav } from '@/context/NavContext';
import { useToast } from '@/components/ui/Toast';
import { fetchDailyLog, upsertDailyLog, fetchRecentLogs, fetchLogsRange } from '@/lib/api';
import type { DailyLog } from '@/lib/types';
import { NUTRITION_MODULES, getRecipeDetail } from '@/lib/moduleData';
import type { RecipeDetail } from '@/lib/moduleData';
import { Card } from '@/components/ui/Card';
import { Sheet } from '@/components/ui/Sheet';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { ErrorState } from '@/components/ui/Feedback';
import { ArrowLeft, Plus, Minus, Check, TrendingUp, Sparkles, AlertCircle, Heart, Leaf, Clock, Users, ChefHat } from 'lucide-react';
import { todayISO, pct, dayLabel, isoDate, addDays, dailyPick } from '@/lib/utils';
import { dietPrefsFor, foodAllowed, recipeAllowed } from '@/lib/diet';
import { cn } from '@/lib/cn';

export function NutritionScreen({ moduleId }: { moduleId: string }) {
  const { user, profile } = useAuth();
  const { back } = useNav();
  const { toast } = useToast();
  const [log, setLog] = useState<DailyLog | null>(null);
  const [recent, setRecent] = useState<DailyLog[]>([]);
  const [monthLogs, setMonthLogs] = useState<DailyLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [activeTab, setActiveTab] = useState<'today' | 'foods' | 'learn'>('today');
  const [recipeDetail, setRecipeDetail] = useState<RecipeDetail | null>(null);

  const mod = NUTRITION_MODULES.find((m) => m.id === moduleId);
  const prefs = dietPrefsFor(profile);
  const diet = prefs.diet;

  const load = useCallback(async () => {
    if (!user || !mod) return;
    setLoading(true);
    setLoadError(false);
    try {
      const me = new Date();
      const ms = addDays(me, -29);
      const [l, r, ml] = await Promise.all([
        fetchDailyLog(user.id),
        fetchRecentLogs(user.id, 7),
        fetchLogsRange(user.id, isoDate(ms), isoDate(me)),
      ]);
      setLog(l);
      setRecent(r);
      setMonthLogs(ml);
    } catch (e) {
      console.error('nutrition load error', e);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [user, mod]);

  useEffect(() => {
    load();
  }, [load]);

  const fieldName = mod ? ({
    protein: 'protein_g', fibre: 'fibre_g', fat: 'fat_g', carbs: 'carbs_g', fruit_veg: 'fruit_veg_servings',
  } as const)[mod.id] : null;
  const target = mod ? (mod.id === 'protein' ? (profile?.protein_goal_g ?? mod.defaultTarget) : mod.defaultTarget) : 0;
  const value = fieldName ? ((log?.[fieldName] as number) ?? 0) : 0;
  const remaining = Math.max(0, target - value);
  const p = pct(value, target);

  const foods = useMemo(() => mod ? mod.foods.filter((f) => foodAllowed(prefs, f)) : [], [mod, prefs]);
  const dailyFood = useMemo(() => mod ? dailyPick(foods, mod.id) : null, [foods, mod]);
  const allowedRecipes = mod ? mod.recipes.filter((r) => recipeAllowed(prefs, r.name)) : [];

  if (!mod || !dailyFood) return null;

  async function save(patch: Partial<DailyLog>, msg?: string) {
    if (!user) return;
    try {
      const updated = await upsertDailyLog(user.id, todayISO(), patch);
      setLog(updated);
      if (msg) toast(msg, 'success');
    } catch (e) {
      console.error('nutrition save error', e);
      toast('Could not save — please try again', 'error');
    }
  }

  function setVal(v: number) {
    if (!fieldName) return;
    const clamped = Math.max(0, v);
    save({ [fieldName]: clamped } as Partial<DailyLog>, v >= target ? `${mod!.title} goal reached 🌸` : undefined);
  }

  const weekAvg = fieldName ? recent.reduce((a, l) => a + (((l[fieldName] as number) ?? 0)), 0) / Math.max(1, recent.length) : 0;
  const monthAvg = fieldName ? monthLogs.reduce((a, l) => a + (((l[fieldName] as number) ?? 0)), 0) / Math.max(1, monthLogs.length) : 0;
  const weekHitDays = fieldName ? recent.filter((l) => ((l[fieldName] as number) ?? 0) >= target).length : 0;

  if (loading) return <div className="px-5 py-6 space-y-4"><div className="skeleton h-96 rounded-3xl" /></div>;
  if (loadError) {
    return (
      <div className="px-5 pt-6 pb-28 max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-5">
          <button onClick={back} aria-label="Back" className="tap-target rounded-full p-2 hover:bg-[rgb(var(--bg-soft))] transition"><ArrowLeft size={22} /></button>
          <h1 className="font-display text-2xl font-semibold tracking-tight">{mod.title}</h1>
        </div>
        <ErrorState onRetry={load} />
      </div>
    );
  }

  return (
    <div className="px-5 pt-6 pb-28 max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-5">
        <button onClick={back} aria-label="Back" className="tap-target rounded-full p-2 hover:bg-[rgb(var(--bg-soft))] transition"><ArrowLeft size={22} /></button>
        <div className="flex items-center gap-2.5">
          <div className="grid place-items-center h-10 w-10 rounded-2xl" style={{ background: `${mod.color}22` }}>
            <span className="text-xl">{mod.emoji}</span>
          </div>
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight">{mod.title}</h1>
            <p className="text-sm text-soft">Nourish, don't restrict</p>
          </div>
        </div>
      </div>

      <div className="flex p-1 surface-2 rounded-2xl border border-soft gap-1 mb-5">
        {(['today', 'foods', 'learn'] as const).map((t) => (
          <button key={t} onClick={() => setActiveTab(t)} aria-pressed={activeTab === t}
            className={cn('flex-1 tap-target rounded-xl px-3 py-2 text-sm font-semibold transition-all',
              activeTab === t ? 'gradient-bloom text-white shadow-soft' : 'text-soft')}>
            {t === 'today' ? 'Today' : t === 'foods' ? 'Foods' : 'Learn'}
          </button>
        ))}
      </div>

      {activeTab === 'today' && (
        <div className="space-y-4 animate-fade-up">
          <Card>
            <div className="flex items-center justify-around mb-5">
              <ProgressRing progress={p} size={130} stroke={11} color={mod.color}>
                <span className="font-display text-3xl font-bold">{value}</span>
                <span className="text-xs text-faint">{mod.unit}</span>
              </ProgressRing>
              <div className="text-center max-w-[40%]">
                <p className="text-4xl mb-1">{mod.emoji}</p>
                <p className="text-sm text-soft">Goal {target}{mod.unit}</p>
                <p className="text-xs text-faint mt-1">{remaining}{mod.unit} left</p>
              </div>
            </div>
            <div className="flex items-center gap-3 mb-3">
              <button onClick={() => setVal(value - (mod.unit === 'g' ? 5 : 1))} disabled={value === 0} className="tap-target grid place-items-center h-12 w-12 rounded-2xl btn-ghost"><Minus size={20} /></button>
              <input type="number" value={value || ''} onChange={(e) => setVal(Number(e.target.value))} className="input text-center font-display text-xl font-bold" placeholder="0" inputMode="numeric" />
              <button onClick={() => setVal(value + (mod.unit === 'g' ? 5 : 1))} className="tap-target grid place-items-center h-12 w-12 rounded-2xl btn-primary"><Plus size={20} /></button>
            </div>
            <div className="flex flex-wrap gap-2 justify-center">
              {(mod.unit === 'g' ? [5, 10, 15, 25] : [1, 2, 3]).map((n) => (
                <button key={n} onClick={() => setVal(value + n)} className="chip">+{n}{mod.unit}</button>
              ))}
            </div>
          </Card>

          <Card>
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp size={18} style={{ color: mod.color }} />
              <p className="font-semibold text-sm">Progress trends</p>
            </div>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <MiniStat label="Weekly avg" value={`${weekAvg}${mod.unit}`} sub={`${weekHitDays}/7 at goal`} />
              <MiniStat label="Monthly avg" value={`${monthAvg}${mod.unit}`} sub={`${monthLogs.length} days`} />
            </div>
            <div className="flex items-end justify-between gap-1 h-20">
              {recent.slice().reverse().map((l, i) => {
                const v = fieldName ? ((l[fieldName] as number) ?? 0) : 0;
                const lp = Math.min(100, (v / target) * 100);
                const hit = v >= target;
                return (
                  <div key={l.id || i} className="flex-1 flex flex-col items-center gap-1">
                    <div className="w-full h-full flex items-end">
                      <div className="w-full rounded-t-md transition-all duration-700" style={{ height: `${Math.max(4, lp)}%`, background: hit ? mod.color : `${mod.color}50` }} />
                    </div>
                    <span className="text-[9px] text-faint">{dayLabel(l.log_date).slice(0, 1)}</span>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card className="bg-gradient-to-br from-[rgb(var(--surface))] to-[rgb(var(--surface-2))]">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles size={16} style={{ color: 'rgb(var(--accent))' }} />
              <span className="text-xs font-semibold uppercase tracking-wide text-faint">Today's food pick</span>
            </div>
            <div className="flex items-center gap-4">
              <div className="grid place-items-center h-16 w-16 rounded-2xl" style={{ background: `${mod.color}18` }}>
                <span className="text-3xl">{dailyFood.emoji}</span>
              </div>
              <div className="flex-1">
                <p className="font-display text-lg font-semibold">{dailyFood.name}</p>
                <p className="text-xs text-soft">{dailyFood.serving} · {dailyFood.protein}g protein</p>
                <p className="text-sm text-soft mt-1">{dailyFood.benefit}</p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {activeTab === 'foods' && (
        <div className="space-y-4 animate-fade-up">
          {diet !== 'non_vegetarian' && (
            <div className="flex items-center gap-2 px-1">
              <Leaf size={14} style={{ color: '#2bab7c' }} />
              <p className="text-xs text-soft">
                Showing {diet} options{!prefs.eatsEggs ? ' — no egg-based suggestions' : ''}. No meat imagery, ever.
              </p>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            {foods.map((f) => (
              <Card key={f.name} className="p-4">
                <div className="grid place-items-center h-14 w-14 rounded-2xl mb-3" style={{ background: `${mod.color}18` }}>
                  <span className="text-3xl">{f.emoji}</span>
                </div>
                <p className="font-semibold text-sm">{f.name}</p>
                <p className="text-xs text-faint mt-0.5">{f.serving}</p>
                <div className="flex items-center gap-1 mt-2">
                  <span className="text-xs font-bold" style={{ color: mod.color }}>{f.protein}g</span>
                  <span className="text-[10px] text-faint">protein/serving</span>
                </div>
                <p className="text-xs text-soft mt-2">{f.benefit}</p>
              </Card>
            ))}
          </div>

          <h2 className="font-display text-lg font-semibold mt-6 mb-2">Healthy recipes</h2>
          {allowedRecipes.length === 0 && (
            <p className="text-sm text-soft mb-3">No recipes match your food preferences yet — try updating them in Settings.</p>
          )}
          <div className="grid grid-cols-2 gap-3">
            {allowedRecipes.map((r) => {
              const detail = getRecipeDetail(r.name);
              return (
                <Card key={r.name} interactive className="p-0 overflow-hidden" onClick={() => detail && setRecipeDetail(detail)}>
                  <div className="h-28 grid place-items-center" style={{ background: `linear-gradient(135deg, ${mod.color}30, ${mod.color}10)` }}>
                    <span className="text-5xl">{r.emoji}</span>
                  </div>
                  <div className="p-3.5">
                    <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full" style={{ background: `${mod.color}18`, color: mod.color }}>{r.tag}</span>
                    <p className="font-semibold text-sm mt-2">{r.name}</p>
                    <p className="text-xs text-soft mt-1">{r.desc}</p>
                    {detail && (
                      <div className="flex items-center gap-2 mt-2 text-[10px] text-faint">
                        <Clock size={10} /> {detail.prepTime}
                        <span>·</span>
                        <span>{detail.difficulty}</span>
                      </div>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'learn' && (
        <div className="space-y-4 animate-fade-up">
          <Card>
            <div className="flex items-center gap-2 mb-3">
              <Heart size={18} style={{ color: mod.color }} />
              <p className="font-semibold text-sm">Benefits for PCOS</p>
            </div>
            <div className="space-y-2.5">
              {mod.benefits.map((b, i) => (
                <div key={i} className="flex items-start gap-2.5">
                  <div className="grid place-items-center h-5 w-5 rounded-full shrink-0 mt-0.5" style={{ background: `${mod.color}22` }}>
                    <Check size={12} style={{ color: mod.color }} />
                  </div>
                  <p className="text-sm text-soft">{b}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <div className="flex items-center gap-2 mb-3">
              <AlertCircle size={18} style={{ color: 'rgb(var(--warning))' }} />
              <p className="font-semibold text-sm">Common mistakes</p>
            </div>
            <div className="space-y-2.5">
              {mod.commonMistakes.map((m, i) => (
                <div key={i} className="flex items-start gap-2.5">
                  <span className="text-sm shrink-0 mt-0.5">⚠️</span>
                  <p className="text-sm text-soft">{m}</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-faint mt-3 text-center">We encourage healthier choices — never shame your habits.</p>
          </Card>
        </div>
      )}

      {recipeDetail && <RecipeDetailSheet detail={recipeDetail} color={mod.color} onClose={() => setRecipeDetail(null)} />}
    </div>
  );
}

function RecipeDetailSheet({ detail, color, onClose }: { detail: RecipeDetail; color: string; onClose: () => void }) {
  return (
    <Sheet open onClose={onClose} title={detail.name}>
      <div className="space-y-5 py-2">
        {/* Recipe hero */}
        <div className="grid place-items-center h-32 rounded-3xl" style={{ background: `linear-gradient(135deg, ${color}30, ${color}10)` }}>
          <span className="text-6xl">{detail.emoji}</span>
        </div>

        {/* Quick info */}
        <div className="grid grid-cols-3 gap-3 text-center">
          <RecipeMeta icon={<Clock size={14} />} label="Prep time" value={detail.prepTime} />
          <RecipeMeta icon={<ChefHat size={14} />} label="Difficulty" value={detail.difficulty} />
          <RecipeMeta icon={<Users size={14} />} label="Servings" value={`${detail.servings}`} />
        </div>

        {/* Nutrition */}
        <div className="grid grid-cols-4 gap-2">
          <NutriStat label="Protein" value={`${detail.protein}`} color="#ff619c" />
          <NutriStat label="Fibre" value={`${detail.fibre}`} color="#2bab7c" />
          <NutriStat label="Calories" value={detail.calories} color="#ffb388" />
          <NutriStat label="Carbs" value={`${detail.carbs}g`} color="#a98dff" />
        </div>

        {/* Ingredients */}
        <div>
          <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
            <Leaf size={16} style={{ color }} /> Ingredients
          </h3>
          <div className="space-y-2">
            {detail.ingredients.map((ing, i) => (
              <div key={i} className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[rgb(var(--surface-2))]">
                <div className="grid place-items-center h-5 w-5 rounded-full shrink-0 mt-0.5" style={{ background: `${color}22` }}>
                  <Check size={11} style={{ color }} />
                </div>
                <p className="text-sm text-soft">{ing}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Instructions */}
        <div>
          <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
            <ChefHat size={16} style={{ color }} /> Instructions
          </h3>
          <div className="space-y-2.5">
            {detail.instructions.map((step, i) => (
              <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-[rgb(var(--surface-2))]">
                <div className="grid place-items-center h-6 w-6 rounded-full shrink-0 text-xs font-bold text-white" style={{ background: color }}>
                  {i + 1}
                </div>
                <p className="text-sm text-soft">{step}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Healthy tip */}
        <div className="rounded-2xl p-4" style={{ background: `${color}12` }}>
          <div className="flex items-center gap-2 mb-2">
            <Sparkles size={14} style={{ color }} />
            <p className="text-xs font-semibold uppercase tracking-wide text-faint">Healthy tip</p>
          </div>
          <p className="text-sm text-soft">{detail.tip}</p>
        </div>

        {/* Why PCOS-friendly */}
        <div className="rounded-2xl p-4 bg-gradient-to-br from-[rgb(var(--surface))] to-[rgb(var(--surface-2))]">
          <div className="flex items-center gap-2 mb-2">
            <Heart size={14} style={{ color: 'rgb(var(--accent))' }} />
            <p className="text-xs font-semibold uppercase tracking-wide text-faint">Why this is PCOS-friendly</p>
          </div>
          <p className="text-sm text-soft">{detail.whyPcos}</p>
        </div>
      </div>
    </Sheet>
  );
}

function RecipeMeta({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-[rgb(var(--surface-2))] p-3">
      <div className="flex items-center justify-center text-faint mb-1">{icon}</div>
      <p className="font-display text-sm font-bold">{value}</p>
      <p className="text-[10px] text-faint">{label}</p>
    </div>
  );
}

function NutriStat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="rounded-xl bg-[rgb(var(--surface-2))] p-2.5 text-center">
      <p className="font-display text-base font-bold" style={{ color }}>{value}</p>
      <p className="text-[9px] text-faint mt-0.5">{label}</p>
    </div>
  );
}

function MiniStat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-2xl bg-[rgb(var(--surface-2))] p-3.5">
      <p className="text-xs text-faint font-semibold uppercase tracking-wide">{label}</p>
      <p className="font-display text-xl font-bold mt-1">{value}</p>
      <p className="text-[11px] text-faint mt-0.5">{sub}</p>
    </div>
  );
}
