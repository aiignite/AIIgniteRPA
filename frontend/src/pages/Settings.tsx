import { useState, useContext } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  TextField,
  Button,
  Grid,
  Divider,
  Switch,
  FormControlLabel,
  Slider,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Chip,
  Alert,
  Snackbar,
  Tabs,
  Tab,
  Paper,
  IconButton,
  Tooltip,
  RadioGroup,
  Radio,
} from '@mui/material';
import {
  Save as SaveIcon,
  RestartAlt as ResetIcon,
  Speed as SpeedIcon,
  Visibility as VisibilityIcon,
  BugReport as DebugIcon,
  Storage as StorageIcon,
  PhotoCamera as CameraIcon,
  Psychology as AIIcon,
  Tune as TuneIcon,
  Palette as PaletteIcon,
  DarkMode as DarkModeIcon,
  LightMode as LightModeIcon,
  SettingsBrightness as AutoModeIcon,
} from '@mui/icons-material';
import { ThemeModeContext } from '../App';

interface TabPanelProps {
  children: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel({ children, value, index }: TabPanelProps) {
  return (
    <Box role="tabpanel" hidden={value !== index} sx={{ pt: 3 }}>
      {value === index && children}
    </Box>
  );
}

interface EngineSettings {
  executionDelay: number;
  actionTimeout: number;
  retryCount: number;
  retryDelay: number;
  screenshotOnError: boolean;
  headlessMode: boolean;
  parallelTasks: number;
  logLevel: string;
}

interface RecognitionSettings {
  defaultThreshold: number;
  maxSearchTime: number;
  captureFormat: string;
  captureQuality: number;
  highlightElements: boolean;
  multiScaleSearch: boolean;
  grayscaleMatch: boolean;
}

interface NotificationSettings {
  emailOnSuccess: boolean;
  emailOnFailure: boolean;
  webhookUrl: string;
  webhookEnabled: boolean;
  soundEnabled: boolean;
}

export default function Settings() {
  const [tabValue, setTabValue] = useState(0);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' });
  const { mode, toggleTheme } = useContext(ThemeModeContext);
  const [sidebarCompact, setSidebarCompact] = useState(() => localStorage.getItem('rpa-sidebar-compact') === 'true');
  const [animationsEnabled, setAnimationsEnabled] = useState(() => localStorage.getItem('rpa-animations') !== 'false');

  const [engine, setEngine] = useState<EngineSettings>({
    executionDelay: 500,
    actionTimeout: 30,
    retryCount: 3,
    retryDelay: 2,
    screenshotOnError: true,
    headlessMode: false,
    parallelTasks: 1,
    logLevel: 'info',
  });

  const [recognition, setRecognition] = useState<RecognitionSettings>({
    defaultThreshold: 0.8,
    maxSearchTime: 30,
    captureFormat: 'png',
    captureQuality: 90,
    highlightElements: true,
    multiScaleSearch: true,
    grayscaleMatch: false,
  });

  const [notification, setNotification] = useState<NotificationSettings>({
    emailOnSuccess: false,
    emailOnFailure: true,
    webhookUrl: '',
    webhookEnabled: false,
    soundEnabled: true,
  });

  const handleSave = () => {
    // 保存到 localStorage 或发送到后端
    localStorage.setItem('rpa_engine_settings', JSON.stringify(engine));
    localStorage.setItem('rpa_recognition_settings', JSON.stringify(recognition));
    localStorage.setItem('rpa_notification_settings', JSON.stringify(notification));
    setSnackbar({ open: true, message: '设置已保存', severity: 'success' });
  };

  const handleReset = () => {
    setEngine({
      executionDelay: 500,
      actionTimeout: 30,
      retryCount: 3,
      retryDelay: 2,
      screenshotOnError: true,
      headlessMode: false,
      parallelTasks: 1,
      logLevel: 'info',
    });
    setRecognition({
      defaultThreshold: 0.8,
      maxSearchTime: 30,
      captureFormat: 'png',
      captureQuality: 90,
      highlightElements: true,
      multiScaleSearch: true,
      grayscaleMatch: false,
    });
    setNotification({
      emailOnSuccess: false,
      emailOnFailure: true,
      webhookUrl: '',
      webhookEnabled: false,
      soundEnabled: true,
    });
    setSnackbar({ open: true, message: '已恢复默认设置', severity: 'success' });
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
        <Box>
          <Typography variant="h4" sx={{ mb: 0.5 }}>
            系统设置
          </Typography>
          <Typography variant="body2" color="text.secondary">
            配置 RPA 引擎参数、图像识别和通知选项
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="outlined" startIcon={<ResetIcon />} onClick={handleReset} size="small">
            恢复默认
          </Button>
          <Button variant="contained" startIcon={<SaveIcon />} onClick={handleSave} size="small">
            保存设置
          </Button>
        </Box>
      </Box>

      <Paper sx={{ borderRadius: 3 }}>
        <Tabs
          value={tabValue}
          onChange={(_, v) => setTabValue(v)}
          sx={{
            px: 2,
            borderBottom: '1px solid',
            borderColor: 'divider',
            '& .MuiTab-root': { fontWeight: 600, textTransform: 'none' },
          }}
        >
          <Tab icon={<SpeedIcon />} iconPosition="start" label="执行引擎" />
          <Tab icon={<CameraIcon />} iconPosition="start" label="图像识别" />
          <Tab icon={<TuneIcon />} iconPosition="start" label="通知设置" />
          <Tab icon={<PaletteIcon />} iconPosition="start" label="外观设置" />
          <Tab icon={<StorageIcon />} iconPosition="start" label="系统信息" />
        </Tabs>

        <Box sx={{ p: 3 }}>
          {/* 执行引擎设置 */}
          <TabPanel value={tabValue} index={0}>
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                      <SpeedIcon color="primary" fontSize="small" />
                      执行速度
                    </Typography>

                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                      操作间隔延迟: {engine.executionDelay}ms
                    </Typography>
                    <Slider
                      value={engine.executionDelay}
                      onChange={(_, v) => setEngine({ ...engine, executionDelay: v as number })}
                      min={0}
                      max={3000}
                      step={100}
                      marks={[
                        { value: 0, label: '0ms' },
                        { value: 1000, label: '1s' },
                        { value: 2000, label: '2s' },
                        { value: 3000, label: '3s' },
                      ]}
                      sx={{ mb: 3 }}
                    />

                    <TextField
                      label="动作超时 (秒)"
                      type="number"
                      size="small"
                      fullWidth
                      value={engine.actionTimeout}
                      onChange={(e) => setEngine({ ...engine, actionTimeout: parseInt(e.target.value) || 30 })}
                      sx={{ mb: 2 }}
                    />

                    <TextField
                      label="并行任务数"
                      type="number"
                      size="small"
                      fullWidth
                      value={engine.parallelTasks}
                      onChange={(e) => setEngine({ ...engine, parallelTasks: parseInt(e.target.value) || 1 })}
                      inputProps={{ min: 1, max: 10 }}
                    />
                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={12} md={6}>
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                      <DebugIcon color="primary" fontSize="small" />
                      错误处理
                    </Typography>

                    <TextField
                      label="重试次数"
                      type="number"
                      size="small"
                      fullWidth
                      value={engine.retryCount}
                      onChange={(e) => setEngine({ ...engine, retryCount: parseInt(e.target.value) || 0 })}
                      sx={{ mb: 2 }}
                    />

                    <TextField
                      label="重试间隔 (秒)"
                      type="number"
                      size="small"
                      fullWidth
                      value={engine.retryDelay}
                      onChange={(e) => setEngine({ ...engine, retryDelay: parseInt(e.target.value) || 1 })}
                      sx={{ mb: 2 }}
                    />

                    <FormControlLabel
                      control={
                        <Switch
                          checked={engine.screenshotOnError}
                          onChange={(e) => setEngine({ ...engine, screenshotOnError: e.target.checked })}
                        />
                      }
                      label="出错时自动截图"
                    />

                    <FormControl fullWidth size="small" sx={{ mt: 2 }}>
                      <InputLabel>日志级别</InputLabel>
                      <Select
                        value={engine.logLevel}
                        label="日志级别"
                        onChange={(e) => setEngine({ ...engine, logLevel: e.target.value })}
                      >
                        <MenuItem value="debug">Debug</MenuItem>
                        <MenuItem value="info">Info</MenuItem>
                        <MenuItem value="warning">Warning</MenuItem>
                        <MenuItem value="error">Error</MenuItem>
                      </Select>
                    </FormControl>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </TabPanel>

          {/* 图像识别设置 */}
          <TabPanel value={tabValue} index={1}>
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                      <AIIcon color="primary" fontSize="small" />
                      匹配参数
                    </Typography>

                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                      默认匹配阈值: {recognition.defaultThreshold}
                    </Typography>
                    <Slider
                      value={recognition.defaultThreshold}
                      onChange={(_, v) => setRecognition({ ...recognition, defaultThreshold: v as number })}
                      min={0.5}
                      max={1.0}
                      step={0.05}
                      marks={[
                        { value: 0.5, label: '0.5' },
                        { value: 0.7, label: '0.7' },
                        { value: 0.8, label: '0.8' },
                        { value: 0.9, label: '0.9' },
                        { value: 1.0, label: '1.0' },
                      ]}
                      sx={{ mb: 3 }}
                    />

                    <TextField
                      label="最大搜索时间 (秒)"
                      type="number"
                      size="small"
                      fullWidth
                      value={recognition.maxSearchTime}
                      onChange={(e) => setRecognition({ ...recognition, maxSearchTime: parseInt(e.target.value) || 30 })}
                      sx={{ mb: 2 }}
                    />

                    <FormControlLabel
                      control={
                        <Switch
                          checked={recognition.multiScaleSearch}
                          onChange={(e) => setRecognition({ ...recognition, multiScaleSearch: e.target.checked })}
                        />
                      }
                      label="启用多尺度搜索"
                    />

                    <FormControlLabel
                      control={
                        <Switch
                          checked={recognition.grayscaleMatch}
                          onChange={(e) => setRecognition({ ...recognition, grayscaleMatch: e.target.checked })}
                        />
                      }
                      label="灰度模式匹配"
                    />
                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={12} md={6}>
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                      <CameraIcon color="primary" fontSize="small" />
                      截图设置
                    </Typography>

                    <FormControl fullWidth size="small" sx={{ mb: 2 }}>
                      <InputLabel>截图格式</InputLabel>
                      <Select
                        value={recognition.captureFormat}
                        label="截图格式"
                        onChange={(e) => setRecognition({ ...recognition, captureFormat: e.target.value })}
                      >
                        <MenuItem value="png">PNG (无损)</MenuItem>
                        <MenuItem value="jpg">JPEG (压缩)</MenuItem>
                        <MenuItem value="bmp">BMP (原始)</MenuItem>
                      </Select>
                    </FormControl>

                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                      截图质量: {recognition.captureQuality}%
                    </Typography>
                    <Slider
                      value={recognition.captureQuality}
                      onChange={(_, v) => setRecognition({ ...recognition, captureQuality: v as number })}
                      min={10}
                      max={100}
                      step={5}
                      sx={{ mb: 2 }}
                    />

                    <FormControlLabel
                      control={
                        <Switch
                          checked={recognition.highlightElements}
                          onChange={(e) => setRecognition({ ...recognition, highlightElements: e.target.checked })}
                        />
                      }
                      label="匹配时高亮元素"
                    />
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </TabPanel>

          {/* 通知设置 */}
          <TabPanel value={tabValue} index={2}>
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>
                      执行结果通知
                    </Typography>

                    <FormControlLabel
                      control={
                        <Switch
                          checked={notification.emailOnSuccess}
                          onChange={(e) => setNotification({ ...notification, emailOnSuccess: e.target.checked })}
                        />
                      }
                      label="成功时发送通知"
                      sx={{ display: 'block', mb: 1 }}
                    />

                    <FormControlLabel
                      control={
                        <Switch
                          checked={notification.emailOnFailure}
                          onChange={(e) => setNotification({ ...notification, emailOnFailure: e.target.checked })}
                        />
                      }
                      label="失败时发送通知"
                      sx={{ display: 'block', mb: 1 }}
                    />

                    <FormControlLabel
                      control={
                        <Switch
                          checked={notification.soundEnabled}
                          onChange={(e) => setNotification({ ...notification, soundEnabled: e.target.checked })}
                        />
                      }
                      label="启用声音提示"
                    />
                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={12} md={6}>
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>
                      Webhook 集成
                    </Typography>

                    <FormControlLabel
                      control={
                        <Switch
                          checked={notification.webhookEnabled}
                          onChange={(e) => setNotification({ ...notification, webhookEnabled: e.target.checked })}
                        />
                      }
                      label="启用 Webhook"
                      sx={{ display: 'block', mb: 2 }}
                    />

                    <TextField
                      label="Webhook URL"
                      size="small"
                      fullWidth
                      value={notification.webhookUrl}
                      onChange={(e) => setNotification({ ...notification, webhookUrl: e.target.value })}
                      placeholder="https://hooks.example.com/rpa-notify"
                      disabled={!notification.webhookEnabled}
                      helperText="执行完成后向该 URL 发送 POST 请求"
                    />
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </TabPanel>

          {/* 外观设置 */}
          <TabPanel value={tabValue} index={3}>
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                      <DarkModeIcon color="primary" fontSize="small" />
                      主题模式
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 2 }}>
                      {[
                        { value: 'light', icon: <LightModeIcon />, label: '浅色模式' },
                        { value: 'dark', icon: <DarkModeIcon />, label: '深色模式' },
                      ].map((option) => (
                        <Paper
                          key={option.value}
                          onClick={() => { if (mode !== option.value) toggleTheme(); }}
                          sx={{
                            flex: 1,
                            p: 2,
                            cursor: 'pointer',
                            textAlign: 'center',
                            border: '2px solid',
                            borderColor: mode === option.value ? 'primary.main' : 'divider',
                            borderRadius: 2,
                            transition: 'all 0.2s',
                            '&:hover': { borderColor: 'primary.light' },
                          }}
                        >
                          <Box sx={{ color: mode === option.value ? 'primary.main' : 'text.secondary', mb: 1 }}>
                            {option.icon}
                          </Box>
                          <Typography variant="body2" fontWeight={mode === option.value ? 600 : 400}>
                            {option.label}
                          </Typography>
                        </Paper>
                      ))}
                    </Box>
                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={12} md={6}>
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                      <PaletteIcon color="primary" fontSize="small" />
                      界面选项
                    </Typography>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={animationsEnabled}
                          onChange={(e) => {
                            setAnimationsEnabled(e.target.checked);
                            localStorage.setItem('rpa-animations', String(e.target.checked));
                          }}
                        />
                      }
                      label="启用动画效果"
                      sx={{ mb: 1, display: 'block' }}
                    />
                    <Typography variant="caption" color="text.secondary" sx={{ ml: 4.5, display: 'block', mb: 2 }}>
                      关闭可提升低性能设备的流畅度
                    </Typography>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={sidebarCompact}
                          onChange={(e) => {
                            setSidebarCompact(e.target.checked);
                            localStorage.setItem('rpa-sidebar-compact', String(e.target.checked));
                          }}
                        />
                      }
                      label="紧凑侧边栏"
                      sx={{ mb: 1, display: 'block' }}
                    />
                    <Typography variant="caption" color="text.secondary" sx={{ ml: 4.5, display: 'block' }}>
                      减小侧边栏宽度获得更多工作区域
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </TabPanel>

          {/* 系统信息 */}
          <TabPanel value={tabValue} index={4}>
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>
                      系统版本
                    </Typography>

                    {[
                      { label: '应用版本', value: 'v1.0.0' },
                      { label: '前端框架', value: 'React 18.2 + TypeScript' },
                      { label: '后端框架', value: 'FastAPI + SQLAlchemy' },
                      { label: '数据库', value: 'PostgreSQL 14' },
                      { label: '自动化引擎', value: 'PyAutoGUI + OpenCV' },
                      { label: '流程编辑器', value: 'ReactFlow' },
                    ].map((item) => (
                      <Box key={item.label} sx={{ display: 'flex', justifyContent: 'space-between', py: 1, borderBottom: '1px solid', borderColor: 'divider' }}>
                        <Typography variant="body2" color="text.secondary">{item.label}</Typography>
                        <Chip label={item.value} size="small" variant="outlined" />
                      </Box>
                    ))}
                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={12} md={6}>
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>
                      API 端点
                    </Typography>

                    {[
                      { label: '后端服务', value: 'http://localhost:8000', status: '运行中' },
                      { label: 'API 文档', value: '/api/docs', status: '可用' },
                      { label: '健康检查', value: '/api/health', status: '正常' },
                    ].map((item) => (
                      <Box key={item.label} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 1, borderBottom: '1px solid', borderColor: 'divider' }}>
                        <Box>
                          <Typography variant="body2" fontWeight={500}>{item.label}</Typography>
                          <Typography variant="caption" color="text.secondary">{item.value}</Typography>
                        </Box>
                        <Chip label={item.status} size="small" color="success" />
                      </Box>
                    ))}

                    <Alert severity="info" sx={{ mt: 2, borderRadius: 2 }}>
                      完整 API 文档请访问 <a href="http://localhost:8000/api/docs" target="_blank" rel="noreferrer">Swagger UI</a>
                    </Alert>
                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={12}>
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>
                      支持的自动化动作
                    </Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                      {[
                        '鼠标点击', '双击', '右键点击', '移动鼠标', '滚动',
                        '输入文本', '快捷键', '图像点击', '等待图像',
                        '等待延迟', '条件判断', '循环', '截图', '打开应用',
                        '屏幕捕获', '区域截取', '模板匹配',
                      ].map((action) => (
                        <Chip key={action} label={action} size="small" variant="outlined" color="primary" />
                      ))}
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </TabPanel>
        </Box>
      </Paper>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity={snackbar.severity} onClose={() => setSnackbar((s) => ({ ...s, open: false }))}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
