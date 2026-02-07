import { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  Tab,
  Tabs,
  TextField,
  Typography,
  Chip,
  ToggleButton,
  ToggleButtonGroup,
  FormControl,
  Select,
  MenuItem,
  InputLabel,
} from '@mui/material';
import {
  Schedule as ScheduleIcon,
} from '@mui/icons-material';

interface CronPickerProps {
  open: boolean;
  value: string;
  onConfirm: (cron: string) => void;
  onClose: () => void;
}

// 常用预设
const PRESETS = [
  { label: '每分钟', cron: '* * * * *' },
  { label: '每5分钟', cron: '*/5 * * * *' },
  { label: '每15分钟', cron: '*/15 * * * *' },
  { label: '每30分钟', cron: '*/30 * * * *' },
  { label: '每小时', cron: '0 * * * *' },
  { label: '每2小时', cron: '0 */2 * * *' },
  { label: '每天 00:00', cron: '0 0 * * *' },
  { label: '每天 09:00', cron: '0 9 * * *' },
  { label: '每天 18:00', cron: '0 18 * * *' },
  { label: '工作日 09:00', cron: '0 9 * * 1-5' },
  { label: '每周一 09:00', cron: '0 9 * * 1' },
  { label: '每月1日 00:00', cron: '0 0 1 * *' },
];

const MINUTES = Array.from({ length: 60 }, (_, i) => i);
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const DAYS_OF_MONTH = Array.from({ length: 31 }, (_, i) => i + 1);
const MONTHS = [
  { value: 1, label: '一月' },
  { value: 2, label: '二月' },
  { value: 3, label: '三月' },
  { value: 4, label: '四月' },
  { value: 5, label: '五月' },
  { value: 6, label: '六月' },
  { value: 7, label: '七月' },
  { value: 8, label: '八月' },
  { value: 9, label: '九月' },
  { value: 10, label: '十月' },
  { value: 11, label: '十一月' },
  { value: 12, label: '十二月' },
];
const DAYS_OF_WEEK = [
  { value: 0, label: '周日' },
  { value: 1, label: '周一' },
  { value: 2, label: '周二' },
  { value: 3, label: '周三' },
  { value: 4, label: '周四' },
  { value: 5, label: '周五' },
  { value: 6, label: '周六' },
];

type MinuteMode = 'every' | 'interval' | 'specific';
type HourMode = 'every' | 'interval' | 'specific';
type DayMode = 'every' | 'specific';
type MonthMode = 'every' | 'specific';
type WeekMode = 'every' | 'specific';

function parseCronPart(part: string, max: number): { mode: string; interval: number; specific: number[] } {
  if (part === '*') return { mode: 'every', interval: 1, specific: [] };
  if (part.startsWith('*/')) return { mode: 'interval', interval: parseInt(part.slice(2)) || 1, specific: [] };
  // specific values: 1,3,5 or ranges like 1-5
  const values: number[] = [];
  for (const seg of part.split(',')) {
    if (seg.includes('-')) {
      const [a, b] = seg.split('-').map(Number);
      for (let i = a; i <= b; i++) values.push(i);
    } else {
      values.push(Number(seg));
    }
  }
  return { mode: 'specific', interval: 1, specific: values.filter((n) => !isNaN(n)) };
}

export default function CronPicker({ open, value, onConfirm, onClose }: CronPickerProps) {
  const [tab, setTab] = useState(0); // 0=预设, 1=自定义, 2=手动

  // 自定义模式的状态
  const [minuteMode, setMinuteMode] = useState<MinuteMode>('every');
  const [minuteInterval, setMinuteInterval] = useState(5);
  const [minuteSpecific, setMinuteSpecific] = useState<number[]>([0]);

  const [hourMode, setHourMode] = useState<HourMode>('every');
  const [hourInterval, setHourInterval] = useState(1);
  const [hourSpecific, setHourSpecific] = useState<number[]>([9]);

  const [dayMode, setDayMode] = useState<DayMode>('every');
  const [daySpecific, setDaySpecific] = useState<number[]>([1]);

  const [monthMode, setMonthMode] = useState<MonthMode>('every');
  const [monthSpecific, setMonthSpecific] = useState<number[]>([]);

  const [weekMode, setWeekMode] = useState<WeekMode>('every');
  const [weekSpecific, setWeekSpecific] = useState<number[]>([]);

  // 手动输入
  const [manualCron, setManualCron] = useState(value || '0 9 * * *');

  // 初始化：解析传入的 cron 值
  useEffect(() => {
    if (!value) return;
    setManualCron(value);
    try {
      const parts = value.trim().split(/\s+/);
      if (parts.length !== 5) return;

      const m = parseCronPart(parts[0], 59);
      const h = parseCronPart(parts[1], 23);
      const d = parseCronPart(parts[2], 31);
      const mo = parseCronPart(parts[3], 12);
      const w = parseCronPart(parts[4], 6);

      setMinuteMode(m.mode as MinuteMode);
      setMinuteInterval(m.interval);
      setMinuteSpecific(m.specific.length ? m.specific : [0]);

      setHourMode(h.mode as HourMode);
      setHourInterval(h.interval);
      setHourSpecific(h.specific.length ? h.specific : [9]);

      setDayMode(d.mode as DayMode);
      setDaySpecific(d.specific.length ? d.specific : [1]);

      setMonthMode(mo.mode as MonthMode);
      setMonthSpecific(mo.specific);

      setWeekMode(w.mode as WeekMode);
      setWeekSpecific(w.specific);
    } catch {
      // 解析失败忽略
    }
  }, [value, open]);

  // 根据自定义状态生成 cron
  const generatedCron = useMemo(() => {
    const buildPart = (mode: string, interval: number, specific: number[]) => {
      if (mode === 'every') return '*';
      if (mode === 'interval') return `*/${interval}`;
      if (specific.length > 0) return specific.sort((a, b) => a - b).join(',');
      return '*';
    };
    return [
      buildPart(minuteMode, minuteInterval, minuteSpecific),
      buildPart(hourMode, hourInterval, hourSpecific),
      buildPart(dayMode, 1, daySpecific),
      buildPart(monthMode, 1, monthSpecific),
      buildPart(weekMode, 1, weekSpecific),
    ].join(' ');
  }, [minuteMode, minuteInterval, minuteSpecific, hourMode, hourInterval, hourSpecific, dayMode, daySpecific, monthMode, monthSpecific, weekMode, weekSpecific]);

  // 人类可读描述
  const cronDescription = useMemo(() => {
    const target = tab === 2 ? manualCron : generatedCron;
    try {
      const parts = target.split(/\s+/);
      if (parts.length !== 5) return '无效的 Cron 表达式';

      const [min, hr, dom, mon, dow] = parts;
      const segs: string[] = [];

      // 分钟
      if (min === '*') segs.push('每分钟');
      else if (min.startsWith('*/')) segs.push(`每${min.slice(2)}分钟`);
      else segs.push(`在第 ${min} 分`);

      // 小时
      if (hr === '*') segs.push('的每小时');
      else if (hr.startsWith('*/')) segs.push(`每${hr.slice(2)}小时`);
      else segs.push(`${hr}时`);

      // 日
      if (dom !== '*') {
        if (dom.startsWith('*/')) segs.push(`每${dom.slice(2)}天`);
        else segs.push(`${dom}日`);
      }

      // 月
      if (mon !== '*') {
        segs.push(`${mon}月`);
      }

      // 星期
      if (dow !== '*') {
        const dayNames: Record<string, string> = { '0': '日', '1': '一', '2': '二', '3': '三', '4': '四', '5': '五', '6': '六' };
        if (dow === '1-5') {
          segs.push('工作日');
        } else {
          const days = dow.split(',').map((d) => `周${dayNames[d] ?? d}`).join('、');
          segs.push(days);
        }
      }

      return segs.join(' ');
    } catch {
      return '无法解析';
    }
  }, [tab, manualCron, generatedCron]);

  const handleConfirm = () => {
    if (tab === 2) {
      onConfirm(manualCron.trim());
    } else {
      onConfirm(generatedCron);
    }
  };

  const renderNumberButtons = (
    items: number[],
    selected: number[],
    onToggle: (n: number) => void,
    columns: number = 10
  ) => (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
      {items.map((n) => (
        <Chip
          key={n}
          label={String(n).padStart(2, '0')}
          size="small"
          color={selected.includes(n) ? 'primary' : 'default'}
          variant={selected.includes(n) ? 'filled' : 'outlined'}
          onClick={() => onToggle(n)}
          sx={{ minWidth: 40, cursor: 'pointer' }}
        />
      ))}
    </Box>
  );

  const toggleInList = (list: number[], n: number): number[] =>
    list.includes(n) ? list.filter((v) => v !== n) : [...list, n];

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <ScheduleIcon color="primary" />
        Cron 表达式配置
      </DialogTitle>
      <DialogContent dividers>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}>
          <Tab label="常用预设" />
          <Tab label="可视化配置" />
          <Tab label="手动输入" />
        </Tabs>

        {/* 预设 Tab */}
        {tab === 0 && (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {PRESETS.map((p) => (
              <Chip
                key={p.cron}
                label={`${p.label} (${p.cron})`}
                onClick={() => { setManualCron(p.cron); onConfirm(p.cron); }}
                variant={manualCron === p.cron ? 'filled' : 'outlined'}
                color={manualCron === p.cron ? 'primary' : 'default'}
                sx={{ cursor: 'pointer', fontSize: '0.85rem', py: 2 }}
              />
            ))}
          </Box>
        )}

        {/* 可视化 Tab */}
        {tab === 1 && (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {/* 分钟 */}
            <Box>
              <Typography variant="subtitle2" gutterBottom>分钟</Typography>
              <ToggleButtonGroup
                value={minuteMode}
                exclusive
                onChange={(_, v) => v && setMinuteMode(v)}
                size="small"
                sx={{ mb: 1 }}
              >
                <ToggleButton value="every">每分钟</ToggleButton>
                <ToggleButton value="interval">间隔</ToggleButton>
                <ToggleButton value="specific">指定</ToggleButton>
              </ToggleButtonGroup>
              {minuteMode === 'interval' && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Typography variant="body2">每</Typography>
                  <FormControl size="small" sx={{ minWidth: 80 }}>
                    <Select value={minuteInterval} onChange={(e) => setMinuteInterval(Number(e.target.value))}>
                      {[1, 2, 3, 5, 10, 15, 20, 30].map((n) => (
                        <MenuItem key={n} value={n}>{n}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <Typography variant="body2">分钟</Typography>
                </Box>
              )}
              {minuteMode === 'specific' && (
                renderNumberButtons(MINUTES, minuteSpecific, (n) => setMinuteSpecific(toggleInList(minuteSpecific, n)))
              )}
            </Box>

            {/* 小时 */}
            <Box>
              <Typography variant="subtitle2" gutterBottom>小时</Typography>
              <ToggleButtonGroup
                value={hourMode}
                exclusive
                onChange={(_, v) => v && setHourMode(v)}
                size="small"
                sx={{ mb: 1 }}
              >
                <ToggleButton value="every">每小时</ToggleButton>
                <ToggleButton value="interval">间隔</ToggleButton>
                <ToggleButton value="specific">指定</ToggleButton>
              </ToggleButtonGroup>
              {hourMode === 'interval' && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Typography variant="body2">每</Typography>
                  <FormControl size="small" sx={{ minWidth: 80 }}>
                    <Select value={hourInterval} onChange={(e) => setHourInterval(Number(e.target.value))}>
                      {[1, 2, 3, 4, 6, 8, 12].map((n) => (
                        <MenuItem key={n} value={n}>{n}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <Typography variant="body2">小时</Typography>
                </Box>
              )}
              {hourMode === 'specific' && (
                renderNumberButtons(HOURS, hourSpecific, (n) => setHourSpecific(toggleInList(hourSpecific, n)))
              )}
            </Box>

            {/* 日期 */}
            <Box>
              <Typography variant="subtitle2" gutterBottom>日（月中的天）</Typography>
              <ToggleButtonGroup
                value={dayMode}
                exclusive
                onChange={(_, v) => v && setDayMode(v)}
                size="small"
                sx={{ mb: 1 }}
              >
                <ToggleButton value="every">每天</ToggleButton>
                <ToggleButton value="specific">指定</ToggleButton>
              </ToggleButtonGroup>
              {dayMode === 'specific' && (
                renderNumberButtons(DAYS_OF_MONTH, daySpecific, (n) => setDaySpecific(toggleInList(daySpecific, n)))
              )}
            </Box>

            {/* 月份 */}
            <Box>
              <Typography variant="subtitle2" gutterBottom>月份</Typography>
              <ToggleButtonGroup
                value={monthMode}
                exclusive
                onChange={(_, v) => v && setMonthMode(v)}
                size="small"
                sx={{ mb: 1 }}
              >
                <ToggleButton value="every">每月</ToggleButton>
                <ToggleButton value="specific">指定</ToggleButton>
              </ToggleButtonGroup>
              {monthMode === 'specific' && (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                  {MONTHS.map((m) => (
                    <Chip
                      key={m.value}
                      label={m.label}
                      size="small"
                      color={monthSpecific.includes(m.value) ? 'primary' : 'default'}
                      variant={monthSpecific.includes(m.value) ? 'filled' : 'outlined'}
                      onClick={() => setMonthSpecific(toggleInList(monthSpecific, m.value))}
                      sx={{ cursor: 'pointer' }}
                    />
                  ))}
                </Box>
              )}
            </Box>

            {/* 星期 */}
            <Box>
              <Typography variant="subtitle2" gutterBottom>星期</Typography>
              <ToggleButtonGroup
                value={weekMode}
                exclusive
                onChange={(_, v) => v && setWeekMode(v)}
                size="small"
                sx={{ mb: 1 }}
              >
                <ToggleButton value="every">不限</ToggleButton>
                <ToggleButton value="specific">指定</ToggleButton>
              </ToggleButtonGroup>
              {weekMode === 'specific' && (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                  {DAYS_OF_WEEK.map((d) => (
                    <Chip
                      key={d.value}
                      label={d.label}
                      size="small"
                      color={weekSpecific.includes(d.value) ? 'primary' : 'default'}
                      variant={weekSpecific.includes(d.value) ? 'filled' : 'outlined'}
                      onClick={() => setWeekSpecific(toggleInList(weekSpecific, d.value))}
                      sx={{ cursor: 'pointer' }}
                    />
                  ))}
                </Box>
              )}
            </Box>
          </Box>
        )}

        {/* 手动输入 Tab */}
        {tab === 2 && (
          <Box>
            <TextField
              fullWidth
              label="Cron 表达式"
              value={manualCron}
              onChange={(e) => setManualCron(e.target.value)}
              placeholder="* * * * *"
              sx={{ mb: 2 }}
              helperText="格式: 分 时 日 月 周 (例: 0 9 * * 1-5)"
              InputProps={{
                sx: { fontFamily: 'monospace', fontSize: '1.1rem' },
              }}
            />
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Typography variant="caption" color="text.secondary">快速填入: </Typography>
              {PRESETS.slice(0, 6).map((p) => (
                <Chip
                  key={p.cron}
                  label={p.label}
                  size="small"
                  variant="outlined"
                  onClick={() => setManualCron(p.cron)}
                  sx={{ cursor: 'pointer' }}
                />
              ))}
            </Box>
          </Box>
        )}

        {/* 预览区 */}
        <Box sx={{ mt: 3, p: 2, borderRadius: 2, bgcolor: 'action.hover' }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={6}>
              <Typography variant="caption" color="text.secondary">当前表达式</Typography>
              <Typography variant="h6" sx={{ fontFamily: 'monospace', fontWeight: 700 }}>
                {tab === 2 ? manualCron : generatedCron}
              </Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant="caption" color="text.secondary">执行说明</Typography>
              <Typography variant="body1">{cronDescription}</Typography>
            </Grid>
          </Grid>
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose}>取消</Button>
        <Button variant="contained" onClick={handleConfirm}>
          确认
        </Button>
      </DialogActions>
    </Dialog>
  );
}
