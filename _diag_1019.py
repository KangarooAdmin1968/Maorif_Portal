import paramiko, sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')

c = paramiko.SSHClient()
c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
c.connect('169.58.154.191', username='root',
          key_filename=r'C:\Users\UsarZokirov\.ssh\deploy_key', timeout=15)


def run(cmd, timeout=300):
    _, o, e = c.exec_command(cmd, timeout=timeout)
    return o.read().decode('utf-8', 'replace'), e.read().decode('utf-8', 'replace')


print("=== server date ===")
print(run('date')[0])

# hourly stats today
awk = r'''
{
  split($4,a,":"); h=a[2];
  rt=0; if (match($0,/rt=([0-9.]+)/,m)) rt=m[1]+0;
  n[h]++; s[h]+=rt; if (rt>10) slow[h]++;
  if (rt>max[h]) max[h]=rt;
}
END { printf "%-5s %8s %8s %8s %8s\n","hour","req","avgRT",">10s","maxRT";
      for (x in n) printf "%-5s %8d %8.2f %8d %8.1f\n", x, n[x], s[x]/n[x], slow[x]+0, max[x]; }
'''
o, e = run("awk '" + awk + "' /var/log/nginx/access.log | sort")
print("=== hourly (today, CET) ===")
print(o or e)

# 5-minute buckets around 06:00-07:00 CET
awk2 = r'''
match($4, /:06:[0-5][0-9]:/) {
  split($4,a,":"); m=a[3]+0; b=int(m/5)*5;
  rt=0; if (match($0,/rt=([0-9.]+)/,mm)) rt=mm[1]+0;
  n[b]++; s[b]+=rt; if (rt>10) slow[b]++;
}
END { printf "%-8s %8s %8s %8s\n","minute","req","avgRT",">10s";
      for (x in n) printf "06:%02d   %8d %8.2f %8d\n", x, n[x], s[x]/n[x], slow[x]+0; }
'''
o, e = run("awk '" + awk2 + "' /var/log/nginx/access.log | sort")
print("=== 5-min buckets 06:00-06:59 CET ===")
print(o or e)

# slowest requests 06:10-06:30
o, e = run(r"""awk '$4 ~ /:06:(1[0-9]|2[0-9]|3[0-5]):/ {
  rt=0; if (match($0,/rt=([0-9.]+)/,m)) rt=m[1]+0;
  print rt" "$4" "$6" "substr($7,1,80)" "$8}' /var/log/nginx/access.log | sort -rn | head -20""")
print("=== slowest 06:10-06:35 CET ===")
print(o)

# CPU + load around then (sar)
o, e = run("LC_ALL=C sar -s 06:00:00 -e 07:30:00 | head -20")
print("=== sar CPU 06:00-07:30 ===")
print(o or e)
o, e = run("LC_ALL=C sar -q -s 06:00:00 -e 07:30:00 | head -20")
print("=== sar LOAD 06:00-07:30 ===")
print(o or e)
c.close()
