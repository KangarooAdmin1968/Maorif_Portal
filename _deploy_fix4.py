import paramiko, time, sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')

c = paramiko.SSHClient()
c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
c.connect('169.58.154.191', username='root',
          key_filename=r'C:\Users\UsarZokirov\.ssh\deploy_key', timeout=15)

ts = time.strftime('%Y%m%d_%H%M%S')
local = r'D:\Loihalar\Maorif_Portal\portal\management\commands\refresh_rankings.py'
remote = '/var/www/maorif_zafarobod/portal/management/commands/refresh_rankings.py'

sftp = c.open_sftp()
sftp.put(local, remote + f'.bak_{ts}_new')
_, o, e = c.exec_command(
    f'cp {remote} {remote}.bak_{ts} && mv {remote}.bak_{ts}_new {remote} '
    f'&& venv/bin/python -m py_compile {remote} 2>/dev/null; '
    f'cd /var/www/maorif_zafarobod && venv/bin/python -m py_compile {remote} && echo COMPILED')
print('upload:', o.read().decode().strip(), e.read().decode().strip())

# Update crontab: thin peak-window runs to once/hour
_, o, e = c.exec_command('crontab -l')
cron = o.read().decode()
print('--- crontab before ---')
print(cron)
new_cron = cron.replace('10,40 4-6,13-17', '40 4-6,13-17')
if new_cron == cron:
    print('WARNING: pattern not found, crontab unchanged')
else:
    # write via temp file
    sftp.file('/tmp/new_crontab', 'w').write(new_cron)
    _, o, e = c.exec_command(
        f'crontab -l > /root/crontab.bak_{ts} && crontab /tmp/new_crontab && crontab -l')
    print('--- crontab after ---')
    print(o.read().decode())
    print(e.read().decode())
c.close()
