#!/usr/bin/env python3
"""Generate Schedules.tsx and Elements.tsx, output base64."""
import base64, os

DIR = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(DIR, 'frontend/src/pages')

SCHEDULES = """import { useState, useEffect } from 'react';
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, IconButton, Switch, Button, Dialog, DialogTitle,
  DialogContent, DialogActions, TextField, FormControl, InputLabel,
  MenuItem, Chip, Tooltip, Alert, Snackbar, Select, Card, CardActionArea,
  CardContent, Grid, SelectChangeEvent,
} from '@mui/material';
import {
  Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon,
  Schedule as ScheduleIcon, Refresh as RefreshIcon,
} from '@mui/icons-material';
import dayjs from 'dayjs';
import { scheduleApi, workflowApi } from '../api';
"""

print("Script loaded, generating files...")
print(f"Output dir: {OUT}")
print(f"SCHEDULES length: {len(SCHEDULES)}")
