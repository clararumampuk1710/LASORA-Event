import { execSync } from 'child_process';

try {
  console.log('--- GIT REMOTE ---');
  const remote = execSync('git remote -v', { encoding: 'utf-8' });
  console.log(remote);

  console.log('--- GIT BRANCH STATUS ---');
  const branchStatus = execSync('git status -b', { encoding: 'utf-8' });
  console.log(branchStatus);

  console.log('--- GIT SHOW-REF ---');
  const showRef = execSync('git show-ref -h refs/heads/main || git show-ref', { encoding: 'utf-8' }).catch(() => '');
  console.log(showRef);
} catch (err) {
  console.error('Error executing git remote check:', err.message);
}
