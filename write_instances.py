import base64, sys

# Base64 encoded content of Instances.tsx
# Generated to avoid terminal encoding issues
b64 = "aW1wb3J0IHsgdXNlU3RhdGUsIHVzZUVmZmVjdCB9IGZyb20gJ3JlYWN0JzsKaW1wb3J0IHsgdXNlTmF2aWdhdGUgfSBmcm9tICdyZWFjdC1yb3V0ZXItZG9tJzsKaW1wb3J0IHsKICBCb3gsIFR5cG9ncmFwaHksIFRhYmxlLCBUYWJsZUJvZHksIFRhYmxlQ2VsbCwgVGFibGVDb250YWluZXIsCiAgVGFibGVIZWFkLCBUYWJsZVJvdywgQ2FyZCwgQ2hpcCwgSWNvbkJ1dHRvbiwgQnV0dG9uLAogIExpbmVhclByb2dyZXNzLCBGb3JtQ29udHJvbCwgSW5wdXRMYWJlbCwgU2VsZWN0LCBNZW51SXRlbSwKICBUb29sdGlwLCBEaWFsb2csIERpYWxvZ1RpdGxlLCBEaWFsb2dDb250ZW50LCBEaWFsb2dBY3Rpb25zLAp9IGZyb20gJ0BtdWkvbWF0ZXJpYWwnOwppbXBvcnQgewogIFN0b3AgYXMgU3RvcEljb24sIERlbGV0ZSBhcyBEZWxldGVJY29uLCBSZWZyZXNoIGFzIFJlZnJlc2hJY29uLAogIFZpc2liaWxpdHkgYXMgVmlld0ljb24sIFBsYXlDaXJjbGVPdXRsaW5lIGFzIFBsYXlJY29uLAp9IGZyb20gJ0BtdWkvaWNvbnMtbWF0ZXJpYWwnOwppbXBvcnQgeyBpbnN0YW5jZUFwaSB9IGZyb20gJy4uL2FwaSc7CmltcG9ydCBkYXlqcyBmcm9tICdkYXlqcyc7Cgpjb25zdCBzdGF0dXNDb25maWc6IFJlY29yZDxzdHJpbmcsIHsgY29sb3I6ICdzdWNjZXNzJyB8ICdlcnJvcicgfCAnd2FybmluZycgfCAnaW5mbycgfCAnZGVmYXVsdCc7IGxhYmVsOiBzdHJpbmcgfT4gPSB7CiAgY29tcGxldGVkOiB7IGNvbG9yOiAnc3VjY2VzcycsIGxhYmVsOiAn5bey5a6M5oiQJyB9LAogIHJ1bm5pbmc6IHsgY29sb3I6ICdpbmZvJywgbGFiZWw6ICfov5DooYzkuK0nIH0sCiAgZmFpbGVkOiB7IGNvbG9yOiAnZXJyb3InLCBsYWJlbDogJ+Wksei0pScgfSwKICBwZW5kaW5nOiB7IGNvbG9yOiAnd2FybmluZycsIGxhYmVsOiAn562J5b6F5LitJyB9LAogIGNhbmNlbGxlZDogeyBjb2xvcjogJ2RlZmF1bHQnLCBsYWJlbDogJ+W3suWPlua2iCcgfSwKfTsKCmV4cG9ydCBkZWZhdWx0IGZ1bmN0aW9uIEluc3RhbmNlcygpIHsKICBjb25zdCBuYXZpZ2F0ZSA9IHVzZU5hdmlnYXRlKCk7CiAgY29uc3QgW2luc3RhbmNlcywgc2V0SW5zdGFuY2VzXSA9IHVzZVN0YXRlPGFueVtdPihbXSk7CiAgY29uc3QgW2xvYWRpbmcsIHNldExvYWRpbmddID0gdXNlU3RhdGUodHJ1ZSk7CiAgY29uc3QgW3N0YXR1c0ZpbHRlciwgc2V0U3RhdHVzRmlsdGVyXSA9IHVzZVN0YXRlKCcnKTsKICBjb25zdCBbZGVsZXRlRGlhbG9nLCBzZXREZWxldGVEaWFsb2ddID0gdXNlU3RhdGU8c3RyaW5nIHwgbnVsbD4obnVsbCk7CgogIHVzZUVmZmVjdCgoKSA9PiB7IGxvYWRJbnN0YW5jZXMoKTsgfSwgW3N0YXR1c0ZpbHRlcl0pOwoKICBjb25zdCBsb2FkSW5zdGFuY2VzID0gYXN5bmMgKCkgPT4gewogICAgc2V0TG9hZGluZyh0cnVlKTsKICAgIHRyeSB7CiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGluc3RhbmNlQXBpLmxpc3QoeyBzdGF0dXM6IHN0YXR1c0ZpbHRlciB8fCB1bmRlZmluZWQgfSk7CiAgICAgIHNldEluc3RhbmNlcyhyZXMuZGF0YSk7CiAgICB9IGNhdGNoIChlcnIpIHsgY29uc29sZS5lcnJvcihlcnIpOyB9CiAgICBmaW5hbGx5IHsgc2V0TG9hZGluZyhmYWxzZSk7IH0KICB9OwoKICBjb25zdCBoYW5kbGVTdG9wID0gYXN5bmMgKGlkOiBzdHJpbmcpID0+IHsKICAgIHRyeSB7IGF3YWl0IGluc3RhbmNlQXBpLnN0b3AoaWQpOyBsb2FkSW5zdGFuY2VzKCk7IH0gY2F0Y2ggKGVycikgeyBjb25zb2xlLmVycm9yKGVycik7IH0KICB9OwoKICBjb25zdCBoYW5kbGVEZWxldGUgPSBhc3luYyAoKSA9PiB7CiAgICBpZiAoIWRlbGV0ZURpYWxvZykgcmV0dXJuOwogICAgdHJ5IHsgYXdhaXQgaW5zdGFuY2VBcGkuZGVsZXRlKGRlbGV0ZURpYWxvZyk7IHNldERlbGV0ZURpYWxvZyhudWxsKTsgbG9hZEluc3RhbmNlcygpOyB9CiAgICBjYXRjaCAoZXJyKSB7IGNvbnNvbGUuZXJyb3IoZXJyKTsgfQogIH07CgogIHJldHVybiAoCiAgICA8Qm94PgogICAgICA8Qm94IHN4PXt7IGRpc3BsYXk6ICdmbGV4JywganVzdGlmeUNvbnRlbnQ6ICdzcGFjZS1iZXR3ZWVuJywgYWxpZ25JdGVtczogJ2NlbnRlcicsIG1iOiAzIH19PgogICAgICAgIDxCb3g+CiAgICAgICAgICA8VHlwb2dyYXBoeSB2YXJpYW50PSJoNCI+6L+Q6KGM5a6e5L6LPC9UeXBvZ3JhcGh5PgogICAgICAgICAgPFR5cG9ncmFwaHkgdmFyaWFudD0iYm9keTIiIGNvbG9yPSJ0ZXh0LnNlY29uZGFyeSI+5p+l55yL5ZKM566h55CG5rWB56iL5omn6KGM5a6e5L6LPC9UeXBvZ3JhcGh5PgogICAgICAgIDwvQm94PgogICAgICAgIDxCdXR0b24gdmFyaWFudD0ib3V0bGluZWQiIHN0YXJ0SWNvbj17PFJlZnJlc2hJY29uIC8+fSBvbkNsaWNrPXtsb2FkSW5zdGFuY2VzfT7liLfmlrA8L0J1dHRvbj4KICAgICAgPC9Cb3g+CgogICAgICA8Qm94IHN4PXt7IGRpc3BsYXk6ICdmbGV4JywgZ2FwOiAyLCBtYjogMyB9fT4KICAgICAgICA8Rm9ybUNvbnRyb2wgc2l6ZT0ic21hbGwiIHN4PXt7IG1pbldpZHRoOiAxNTAgfX0+CiAgICAgICAgICA8SW5wdXRMYWJlbD7nirbmgIHnrZvpgIk8L0lucHV0TGFiZWw+CiAgICAgICAgICA8U2VsZWN0IHZhbHVlPXtzdGF0dXNGaWx0ZXJ9IGxhYmVsPSLnirbmgIHnrZvpgIkiIG9uQ2hhbmdlPXsoZSkgPT4gc2V0U3RhdHVzRmlsdGVyKGUudGFyZ2V0LnZhbHVlKX0+CiAgICAgICAgICAgIDxNZW51SXRlbSB2YWx1ZT0iIj7lhajpg6g8L01lbnVJdGVtPgogICAgICAgICAgICA8TWVudUl0ZW0gdmFsdWU9InJ1bm5pbmciPui/kOihjOS4rTwvTWVudUl0ZW0+CiAgICAgICAgICAgIDxNZW51SXRlbSB2YWx1ZT0iY29tcGxldGVkIj7lt7Llrozmikg8L01lbnVJdGVtPgogICAgICAgICAgICA8TWVudUl0ZW0gdmFsdWU9ImZhaWxlZCI+5aSx6LSlPC9NZW51SXRlbT4KICAgICAgICAgICAgPE1lbnVJdGVtIHZhbHVlPSJwZW5kaW5nIj7nrYnlvoXkuK08L01lbnVJdGVtPgogICAgICAgICAgPC9TZWxlY3Q+CiAgICAgICAgPC9Gb3JtQ29udHJvbD4KICAgICAgPC9Cb3g+CgogICAgICA8Qm94IHN4PXt7IGRpc3BsYXk6ICdmbGV4JywgZ2FwOiAxLjUsIG1iOiAzLCBmbGV4V3JhcDogJ3dyYXAnIH19PgogICAgICAgIHtbJ3J1bm5pbmcnLCAnY29tcGxldGVkJywgJ2ZhaWxlZCcsICdwZW5kaW5nJ10ubWFwKChzdGF0dXMpID0+IHsKICAgICAgICAgIGNvbnN0IGNvdW50ID0gaW5zdGFuY2VzLmZpbHRlcigoaSkgPT4gaS5zdGF0dXMgPT09IHN0YXR1cykubGVuZ3RoOwogICAgICAgICAgY29uc3QgY2ZnID0gc3RhdHVzQ29uZmlnW3N0YXR1c107CiAgICAgICAgICByZXR1cm4gKAogICAgICAgICAgICA8Q2hpcCBrZXk9e3N0YXR1c30gbGFiZWw9e2Ake2NmZy5sYWJlbH06ICR7Y291bnR9YH0gY29sb3I9e2NmZy5jb2xvcn0KICAgICAgICAgICAgICB2YXJpYW50PXtzdGF0dXNGaWx0ZXIgPT09IHN0YXR1cyA/ICdmaWxsZWQnIDogJ291dGxpbmVkJ30KICAgICAgICAgICAgICBvbkNsaWNrPXsoKSA9PiBzZXRTdGF0dXNGaWx0ZXIoc3RhdHVzRmlsdGVyID09PSBzdGF0dXMgPyAnJyA6IHN0YXR1cyl9CiAgICAgICAgICAgICAgc3g9e3sgY3Vyc29yOiAncG9pbnRlcicgfX0gLz4KICAgICAgICAgICk7CiAgICAgICAgfSl9CiAgICAgIDwvQm94PgoKICAgICAgPENhcmQ+CiAgICAgICAgPFRhYmxlQ29udGFpbmVyPgogICAgICAgICAge2xvYWRpbmcgJiYgPExpbmVhclByb2dyZXNzIC8+fQogICAgICAgICAgPFRhYmxlPgogICAgICAgICAgICA8VGFibGVIZWFkPgogICAgICAgICAgICAgIDxUYWJsZVJvdz4KICAgICAgICAgICAgICAgIDxUYWJsZUNlbGw+5rWB56iL5ZCN56ewPC9UYWJsZUNlbGw+CiAgICAgICAgICAgICAgICA8VGFibGVDZWxsPueKtuaAgTwvVGFibGVDZWxsPgogICAgICAgICAgICAgICAgPFRhYmxlQ2VsbD7ov5vluqY8L1RhYmxlQ2VsbD4KICAgICAgICAgICAgICAgIDxUYWJsZUNlbGw+6Kem5Y+R5pa55byPPC9UYWJsZUNlbGw+CiAgICAgICAgICAgICAgICA8VGFibGVDZWxsPuW8gOWni+aXtumXtDwvVGFibGVDZWxsPgogICAgICAgICAgICAgICAgPFRhYmxlQ2VsbD7nu5PmnZ/ml7bpl7Q8L1RhYmxlQ2VsbD4KICAgICAgICAgICAgICAgIDxUYWJsZUNlbGwgYWxpZ249InJpZ2h0Ij7mk43kvZw8L1RhYmxlQ2VsbD4KICAgICAgICAgICAgICA8L1RhYmxlUm93PgogICAgICAgICAgICA8L1RhYmxlSGVhZD4KICAgICAgICAgICAgPFRhYmxlQm9keT4KICAgICAgICAgICAgICB7aW5zdGFuY2VzLm1hcCgoaW5zdCkgPT4gewogICAgICAgICAgICAgICAgY29uc3QgY2ZnID0gc3RhdHVzQ29uZmlnW2luc3Quc3RhdHVzXSB8fCBzdGF0dXNDb25maWcucGVuZGluZzsKICAgICAgICAgICAgICAgIHJldHVybiAoCiAgICAgICAgICAgICAgICAgIDxUYWJsZVJvdyBrZXk9e2luc3QuaWR9IGhvdmVyPgogICAgICAgICAgICAgICAgICAgIDxUYWJsZUNlbGw+CiAgICAgICAgICAgICAgICAgICAgICA8VHlwb2dyYXBoeSB2YXJpYW50PSJib2R5MiIgZm9udFdlaWdodD17NTAwfT57aW5zdC53b3JrZmxvd19uYW1lIHx8ICdVbmtub3duJ308L1R5cG9ncmFwaHk+CiAgICAgICAgICAgICAgICAgICAgICA8VHlwb2dyYXBoeSB2YXJpYW50PSJjYXB0aW9uIiBjb2xvcj0idGV4dC5zZWNvbmRhcnkiPntpbnN0LmlkLnNsaWNlKDAsIDgpfS4uLjwvVHlwb2dyYXBoeT4KICAgICAgICAgICAgICAgICAgICA8L1RhYmxlQ2VsbD4KICAgICAgICAgICAgICAgICAgICA8VGFibGVDZWxsPjxDaGlwIGxhYmVsPXtjZmcubGFiZWx9IGNvbG9yPXtjZmcuY29sb3J9IHNpemU9InNtYWxsIiAvPjwvVGFibGVDZWxsPgogICAgICAgICAgICAgICAgICAgIDxUYWJsZUNlbGwgc3g9e3sgbWluV2lkdGg6IDE0MCB9fT4KICAgICAgICAgICAgICAgICAgICAgIDxCb3ggc3g9e3sgZGlzcGxheTogJ2ZsZXgnLCBhbGlnbkl0ZW1zOiAnY2VudGVyJywgZ2FwOiAxIH19PgogICAgICAgICAgICAgICAgICAgICAgICA8TGluZWFyUHJvZ3Jlc3MgdmFyaWFudD0iZGV0ZXJtaW5hdGUiIHZhbHVlPXtpbnN0LnByb2dyZXNzfQogICAgICAgICAgICAgICAgICAgICAgICAgIHN4PXt7IGZsZXg6IDEsIGJvcmRlclJhZGl1czogNSwgaGVpZ2h0OiA2IH19CiAgICAgICAgICAgICAgICAgICAgICAgICAgY29sb3I9e2luc3Quc3RhdHVzID09PSAnZmFpbGVkJyA/ICdlcnJvcicgOiAncHJpbWFyeSd9IC8+CiAgICAgICAgICAgICAgICAgICAgICAgIDxUeXBvZ3JhcGh5IHZhcmlhbnQ9ImNhcHRpb24iIHN4PXt7IG1pbldpZHRoOiAzNSB9fT57aW5zdC5wcm9ncmVzc30lPC9UeXBvZ3JhcGh5PgogICAgICAgICAgICAgICAgICAgICAgPC9Cb3g+CiAgICAgICAgICAgICAgICAgICAgPC9UYWJsZUNlbGw+CiAgICAgICAgICAgICAgICAgICAgPFRhYmxlQ2VsbD4KICAgICAgICAgICAgICAgICAgICAgIDxDaGlwIGxhYmVsPXtpbnN0LnRyaWdnZXJlZF9ieSA9PT0gJ21hbnVhbCcgPyAn5omL5YqoJyA6IGluc3QudHJpZ2dlcmVkX2J5ID09PSAnc2NoZWR1bGUnID8gJ+iuoeWIkicgOiAnQVBJJ30KICAgICAgICAgICAgICAgICAgICAgICAgc2l6ZT0ic21hbGwiIHZhcmlhbnQ9Im91dGxpbmVkIiAvPgogICAgICAgICAgICAgICAgICAgIDwvVGFibGVDZWxsPgogICAgICAgICAgICAgICAgICAgIDxUYWJsZUNlbGw+CiAgICAgICAgICAgICAgICAgICAgICA8VHlwb2dyYXBoeSB2YXJpYW50PSJib2R5MiIgY29sb3I9InRleHQuc2Vjb25kYXJ5Ij4KICAgICAgICAgICAgICAgICAgICAgICAge2luc3Quc3RhcnRlZF9hdCA/IGRheWpzKGluc3Quc3RhcnRlZF9hdCkuZm9ybWF0KCdZWVlZLU1NLUREIEhIOm1tOnNzJykgOiAnLSd9CiAgICAgICAgICAgICAgICAgICAgICA8L1R5cG9ncmFwaHk+CiAgICAgICAgICAgICAgICAgICAgPC9UYWJsZUNlbGw+CiAgICAgICAgICAgICAgICAgICAgPFRhYmxlQ2VsbD4KICAgICAgICAgICAgICAgICAgICAgIDxUeXBvZ3JhcGh5IHZhcmlhbnQ9ImJvZHkyIiBjb2xvcj0idGV4dC5zZWNvbmRhcnkiPgogICAgICAgICAgICAgICAgICAgICAgICB7aW5zdC5maW5pc2hlZF9hdCA/IGRheWpzKGluc3QuZmluaXNoZWRfYXQpLmZvcm1hdCgnWVlZWS1NTS1ERCBISDptbTpzcycpIDogJy0nfQogICAgICAgICAgICAgICAgICAgICAgPC9UeXBvZ3JhcGh5PgogICAgICAgICAgICAgICAgICAgIDwvVGFibGVDZWxsPgogICAgICAgICAgICAgICAgICAgIDxUYWJsZUNlbGwgYWxpZ249InJpZ2h0Ij4KICAgICAgICAgICAgICAgICAgICAgIDxUb29sdGlwIHRpdGxlPSLmn6XnnIvml6Xlv5ciPgogICAgICAgICAgICAgICAgICAgICAgICA8SWNvbkJ1dHRvbiBzaXplPSJzbWFsbCIgb25DbGljaz17KCkgPT4gbmF2aWdhdGUoYC9sb2dzP2luc3RhbmNlX2lkPSR7aW5zdC5pZH1gKX0+CiAgICAgICAgICAgICAgICAgICAgICAgICAgPFZpZXdJY29uIGZvbnRTaXplPSJzbWFsbCIgLz4KICAgICAgICAgICAgICAgICAgICAgICAgPC9JY29uQnV0dG9uPgogICAgICAgICAgICAgICAgICAgICAgPC9Ub29sdGlwPgogICAgICAgICAgICAgICAgICAgICAgeyhpbnN0LnN0YXR1cyA9PT0gJ3J1bm5pbmcnIHx8IGluc3Quc3RhdHVzID09PSAncGVuZGluZycpICYmICgKICAgICAgICAgICAgICAgICAgICAgICAgPFRvb2x0aXAgdGl0bGU9IuWBnOatsiI+CiAgICAgICAgICAgICAgICAgICAgICAgICAgPEljb25CdXR0b24gc2l6ZT0ic21hbGwiIGNvbG9yPSJ3YXJuaW5nIiBvbkNsaWNrPXsoKSA9PiBoYW5kbGVTdG9wKGluc3QuaWQpfT4KICAgICAgICAgICAgICAgICAgICAgICAgICAgIDxTdG9wSWNvbiBmb250U2l6ZT0ic21hbGwiIC8+CiAgICAgICAgICAgICAgICAgICAgICAgICAgPC9JY29uQnV0dG9uPgogICAgICAgICAgICAgICAgICAgICAgICA8L1Rvb2x0aXA+CiAgICAgICAgICAgICAgICAgICAgICApfQogICAgICAgICAgICAgICAgICAgICAgPFRvb2x0aXAgdGl0bGU9IuWIoOmZpCI+CiAgICAgICAgICAgICAgICAgICAgICAgIDxJY29uQnV0dG9uIHNpemU9InNtYWxsIiBjb2xvcj0iZXJyb3IiIG9uQ2xpY2s9eygpID0+IHNldERlbGV0ZURpYWxvZyhpbnN0LmlkKX0+CiAgICAgICAgICAgICAgICAgICAgICAgICAgPERlbGV0ZUljb24gZm9udFNpemU9InNtYWxsIiAvPgogICAgICAgICAgICAgICAgICAgICAgICA8L0ljb25CdXR0b24+CiAgICAgICAgICAgICAgICAgICAgICA8L1Rvb2x0aXA+CiAgICAgICAgICAgICAgICAgICAgPC9UYWJsZUNlbGw+CiAgICAgICAgICAgICAgICAgIDwvVGFibGVSb3c+CiAgICAgICAgICAgICAgICApOwogICAgICAgICAgICAgIH0pfQogICAgICAgICAgICAgIHshbG9hZGluZyAmJiBpbnN0YW5jZXMubGVuZ3RoID09PSAwICYmICgKICAgICAgICAgICAgICAgIDxUYWJsZVJvdz4KICAgICAgICAgICAgICAgICAgPFRhYmxlQ2VsbCBjb2xTcGFuPXs3fSBhbGlnbj0iY2VudGVyIiBzeD17eyBweTogNiB9fT4KICAgICAgICAgICAgICAgICAgICA8UGxheUljb24gc3g9e3sgZm9udFNpemU6IDQ4LCBjb2xvcjogJ3RleHQuZGlzYWJsZWQnLCBtYjogMSB9fSAvPgogICAgICAgICAgICAgICAgICAgIDxUeXBvZ3JhcGh5IGNvbG9yPSJ0ZXh0LnNlY29uZGFyeSI+5pqC5peg5omn6KGM5a6e5L6LPC9UeXBvZ3JhcGh5PgogICAgICAgICAgICAgICAgICA8L1RhYmxlQ2VsbD4KICAgICAgICAgICAgICAgIDwvVGFibGVSb3c+CiAgICAgICAgICAgICAgKX0KICAgICAgICAgICAgPC9UYWJsZUJvZHk+CiAgICAgICAgICA8L1RhYmxlPgogICAgICAgIDwvVGFibGVDb250YWluZXI+CiAgICAgIDwvQ2FyZD4KCiAgICAgIDxEaWFsb2cgb3Blbj17ISFkZWxldGVEaWFsb2d9IG9uQ2xvc2U9eygpID0+IHNldERlbGV0ZURpYWxvZyhudWxsKX0+CiAgICAgICAgPERpYWxvZ1RpdGxlPuehruiupOWIoOmZpDwvRGlhbG9nVGl0bGU+CiAgICAgICAgPERpYWxvZ0NvbnRlbnQ+PFR5cG9ncmFwaHk+56Gu6K6k5Yig6Zmk6K+l5omn6KGM5a6e5L6L5Y+K5YW25omA5pyJ5pel5b+X77yfPC9UeXBvZ3JhcGh5PjwvRGlhbG9nQ29udGVudD4KICAgICAgICA8RGlhbG9nQWN0aW9ucz4KICAgICAgICAgIDxCdXR0b24gb25DbGljaz17KCkgPT4gc2V0RGVsZXRlRGlhbG9nKG51bGwpfT7lj5bmtog8L0J1dHRvbj4KICAgICAgICAgIDxCdXR0b24gb25DbGljaz17aGFuZGxlRGVsZXRlfSBjb2xvcj0iZXJyb3IiIHZhcmlhbnQ9ImNvbnRhaW5lZCI+5Yig6ZmkPC9CdXR0b24+CiAgICAgICAgPC9EaWFsb2dBY3Rpb25zPgogICAgICA8L0RpYWxvZz4KICAgIDwvQm94PgogICk7Cn0K"

import base64
target = '/Users/wyh/Documents/GitCode/RPA/rpa_copilot/frontend/src/pages/Instances.tsx'
content = base64.b64decode(b64).decode('utf-8')
with open(target, 'w', encoding='utf-8') as f:
    f.write(content)
lines = content.count('\n')
print(f'Written {lines} lines to {target}')

const statusConfig: Record<string, { color: 'success' | 'error' | 'warning' | 'info' | 'default'; label: string }> = {
  completed: { color: 'success', label: '已完成' },
  running: { color: 'info', label: '运行中' },
  failed: { color: 'error', label: '失败' },
  pending: { color: 'warning', label: '等待中' },
  cancelled: { color: 'default', label: '已取消' },
};

export default function Instances() {
  const navigate = useNavigate();
  const [instances, setInstances] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [deleteDialog, setDeleteDialog] = useState<string | null>(null);

  useEffect(() => { loadInstances(); }, [statusFilter]);

  const loadInstances = async () => {
    setLoading(true);
    try {
      const res = await instanceApi.list({ status: statusFilter || undefined });
      setInstances(res.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleStop = async (id: string) => {
    try { await instanceApi.stop(id); loadInstances(); } catch (err) { console.error(err); }
  };

  const handleDelete = async () => {
    if (!deleteDialog) return;
    try { await instanceApi.delete(deleteDialog); setDeleteDialog(null); loadInstances(); }
    catch (err) { console.error(err); }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h4">运行实例</Typography>
          <Typography variant="body2" color="text.secondary">查看和管理流程执行实例</Typography>
        </Box>
        <Button variant="outlined" startIcon={<RefreshIcon />} onClick={loadInstances}>刷新</Button>
      </Box>

      <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel>状态筛选</InputLabel>
          <Select value={statusFilter} label="状态筛选" onChange={(e) => setStatusFilter(e.target.value)}>
            <MenuItem value="">全部</MenuItem>
            <MenuItem value="running">运行中</MenuItem>
            <MenuItem value="completed">已完成</MenuItem>
            <MenuItem value="failed">失败</MenuItem>
            <MenuItem value="pending">等待中</MenuItem>
          </Select>
        </FormControl>
      </Box>

      <Box sx={{ display: 'flex', gap: 1.5, mb: 3, flexWrap: 'wrap' }}>
        {['running', 'completed', 'failed', 'pending'].map((status) => {
          const count = instances.filter((i) => i.status === status).length;
          const cfg = statusConfig[status];
          return (
            <Chip key={status} label={`${cfg.label}: ${count}`} color={cfg.color}
              variant={statusFilter === status ? 'filled' : 'outlined'}
              onClick={() => setStatusFilter(statusFilter === status ? '' : status)}
              sx={{ cursor: 'pointer' }} />
          );
        })}
      </Box>

      <Card>
        <TableContainer>
          {loading && <LinearProgress />}
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>流程名称</TableCell>
                <TableCell>状态</TableCell>
                <TableCell>进度</TableCell>
                <TableCell>触发方式</TableCell>
                <TableCell>开始时间</TableCell>
                <TableCell>结束时间</TableCell>
                <TableCell align="right">操作</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {instances.map((inst) => {
                const cfg = statusConfig[inst.status] || statusConfig.pending;
                return (
                  <TableRow key={inst.id} hover>
                    <TableCell>
                      <Typography variant="body2" fontWeight={500}>{inst.workflow_name || 'Unknown'}</Typography>
                      <Typography variant="caption" color="text.secondary">{inst.id.slice(0, 8)}...</Typography>
                    </TableCell>
                    <TableCell><Chip label={cfg.label} color={cfg.color} size="small" /></TableCell>
                    <TableCell sx={{ minWidth: 140 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <LinearProgress variant="determinate" value={inst.progress}
                          sx={{ flex: 1, borderRadius: 5, height: 6 }}
                          color={inst.status === 'failed' ? 'error' : 'primary'} />
                        <Typography variant="caption" sx={{ minWidth: 35 }}>{inst.progress}%</Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Chip label={inst.triggered_by === 'manual' ? '手动' : inst.triggered_by === 'schedule' ? '计划' : 'API'}
                        size="small" variant="outlined" />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {inst.started_at ? dayjs(inst.started_at).format('YYYY-MM-DD HH:mm:ss') : '-'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {inst.finished_at ? dayjs(inst.finished_at).format('YYYY-MM-DD HH:mm:ss') : '-'}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Tooltip title="查看日志">
                        <IconButton size="small" onClick={() => navigate(`/logs?instance_id=${inst.id}`)}>
                          <ViewIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      {(inst.status === 'running' || inst.status === 'pending') && (
                        <Tooltip title="停止">
                          <IconButton size="small" color="warning" onClick={() => handleStop(inst.id)}>
                            <StopIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                      <Tooltip title="删除">
                        <IconButton size="small" color="error" onClick={() => setDeleteDialog(inst.id)}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                );
              })}
              {!loading && instances.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                    <PlayIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
                    <Typography color="text.secondary">暂无执行实例</Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      <Dialog open={!!deleteDialog} onClose={() => setDeleteDialog(null)}>
        <DialogTitle>确认删除</DialogTitle>
        <DialogContent><Typography>确认删除该执行实例及其所有日志？</Typography></DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog(null)}>取消</Button>
          <Button onClick={handleDelete} color="error" variant="contained">删除</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
'''

import os
target = os.path.join(os.path.dirname(__file__), 'frontend', 'src', 'pages', 'Instances.tsx')
with open(target, 'w', encoding='utf-8') as f:
    f.write(content)
print(f'Written {len(content)} bytes to {target}')
lines = content.count('\n') + (1 if not content.endswith('\n') else 0)
print(f'Total lines: {lines}')
