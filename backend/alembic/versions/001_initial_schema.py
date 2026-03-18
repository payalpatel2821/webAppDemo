"""initial schema: users and tasks tables

Revision ID: 001_initial_schema
Revises:
Create Date: 2026-02-27

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "001_initial_schema"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True,
                  server_default=sa.text("gen_random_uuid()")),
        sa.Column("name", sa.String(100), nullable=False),
        sa.Column("email", sa.String(255), nullable=False),
        sa.Column("password_hash", sa.String(255), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False,
                  server_default=sa.func.now()),
    )
    op.create_index("uq_users_email", "users", ["email"], unique=True)

    op.create_table(
        "tasks",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True,
                  server_default=sa.text("gen_random_uuid()")),
        sa.Column("user_id", postgresql.UUID(as_uuid=True),
                  sa.ForeignKey("users.id"), nullable=False),
        sa.Column("title", sa.String(255), nullable=False),
        sa.Column("description", sa.Text, nullable=True),
        sa.Column("priority", sa.Enum("LOW", "MEDIUM", "HIGH", name="priorityenum"),
                  nullable=False, server_default="MEDIUM"),
        sa.Column("deadline", sa.DateTime(timezone=True), nullable=False),
        sa.Column("reminder_enabled", sa.Boolean, nullable=False, server_default="false"),
        sa.Column("reminder_offset_minutes", sa.Integer, nullable=True),
        sa.Column("reminder_time", sa.DateTime(timezone=True), nullable=True),
        sa.Column("reminder_sent", sa.Boolean, nullable=False, server_default="false"),
        sa.Column("is_completed", sa.Boolean, nullable=False, server_default="false"),
        sa.Column("is_deleted", sa.Boolean, nullable=False, server_default="false"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False,
                  server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False,
                  server_default=sa.func.now()),
    )
    op.create_index("ix_tasks_user_deleted", "tasks", ["user_id", "is_deleted"])
    op.create_index("ix_tasks_deadline", "tasks", ["deadline"])
    op.create_index("ix_tasks_priority", "tasks", ["priority"])
    op.create_index(
        "ix_tasks_reminder_scheduler",
        "tasks",
        ["reminder_enabled", "is_completed", "is_deleted", "reminder_sent", "reminder_time"],
    )


def downgrade() -> None:
    op.drop_index("ix_tasks_reminder_scheduler", table_name="tasks")
    op.drop_index("ix_tasks_priority", table_name="tasks")
    op.drop_index("ix_tasks_deadline", table_name="tasks")
    op.drop_index("ix_tasks_user_deleted", table_name="tasks")
    op.drop_table("tasks")
    op.execute("DROP TYPE IF EXISTS priorityenum")
    op.drop_index("uq_users_email", table_name="users")
    op.drop_table("users")
