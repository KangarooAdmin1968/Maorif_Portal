import paramiko, sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')

c = paramiko.SSHClient()
c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
c.connect('169.58.154.191', username='root',
          key_filename=r'C:\Users\UsarZokirov\.ssh\deploy_key', timeout=15)


def run(cmd, timeout=300):
    _, o, e = c.exec_command(cmd, timeout=timeout)
    return o.read().decode('utf-8', 'replace'), e.read().decode('utf-8', 'replace')


# what URLs hit during 06:15-06:29
o, e = run(r"""awk 'match($4, /:06:(1[5-9]|2[0-9]):/) {
  p=$7; sub(/\?.*/,"",p); gsub(/%[0-9A-Fa-f][0-9A-Fa-f]/,"",p); gsub(/[0-9]+/,"N",p);
  n[p]++ } END { for (p in n) printf "%6d  %s\n", n[p], p }' /var/log/nginx/access.log | sort -rn | head -20""")
print("=== requests 06:15-06:29 CET by path ===")
print(o)

# which IPs / UAs — is the absence-bot or something hammering?
o, e = run(r"""awk 'match($4, /:06:(1[5-9]|2[0-9]):/) {print $1}' /var/log/nginx/access.log | sort | uniq -c | sort -rn | head -10""")
print("=== top IPs 06:15-06:29 ===")
print(o)

# locked errors today
o, e = run("grep -c 'database is locked' /var/www/maorif_zafarobod/logs/django_errors.log")
print("=== locked errors total:", o)

# refresh_rankings last runs — was it running 06:15-06:25?
o, e = run("stat -c '%y' /var/log/refresh_rankings.log; tail -3 /var/log/refresh_rankings.log")
print("=== refresh log ===")
print(o)
c.close()
