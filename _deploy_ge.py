import paramiko, time, sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')

c = paramiko.SSHClient()
c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
c.connect('169.58.154.191', username='root',
          key_filename=r'C:\Users\UsarZokirov\.ssh\deploy_key', timeout=15)

ts = time.strftime('%Y%m%d_%H%M%S')
local = r'D:\Loihalar\Maorif_Portal\portal\templates\portal\grade_entry.html'
remote = '/var/www/maorif_zafarobod/portal/templates/portal/grade_entry.html'

sftp = c.open_sftp()
sftp.put(local, remote + f'.bak_{ts}_new')
_, o, e = c.exec_command(
    f'cp {remote} {remote}.bak_{ts} && mv {remote}.bak_{ts}_new {remote} '
    f'&& grep -c "legacy-save-btn" {remote}')
print('upload + grep:', o.read().decode().strip(), e.read().decode().strip())

_, o, e = c.exec_command('systemctl show gunicorn -p MainPID | cut -d= -f2')
pid = o.read().decode().strip()
print('pid:', pid)
if pid and pid != '0':
    _, o2, e2 = c.exec_command(f'kill -HUP {pid}')
    e2.read()
    print('HUP sent')
time.sleep(3)
_, o3, _ = c.exec_command('systemctl is-active gunicorn nginx')
print('services:', o3.read().decode().strip())
c.close()
