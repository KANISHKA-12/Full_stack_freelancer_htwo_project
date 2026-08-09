#!/bin/bash
# Rewrite commit history to change author
git filter-branch --env-filter '
if [ "$GIT_COMMITTER_NAME" = "amarjeet-choudhary666" ]
then
    export GIT_COMMITTER_NAME="KANISHKA-12"
    export GIT_COMMITTER_EMAIL="kanishka@github.com"
fi
if [ "$GIT_AUTHOR_NAME" = "amarjeet-choudhary666" ]
then
    export GIT_AUTHOR_NAME="KANISHKA-12"
    export GIT_AUTHOR_EMAIL="kanishka@github.com"
fi
' --tag-name-filter cat -- --all
