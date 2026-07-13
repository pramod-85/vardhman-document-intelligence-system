"""add step3 tables

Revision ID: step3_tables_migration
Revises: eb752a7bdf2d
Create Date: 2026-07-08 15:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'step3_tables_migration'
down_revision: Union[str, None] = 'eb752a7bdf2d'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Create heuristic_rule table
    op.create_table('vdis_heuristic_rule',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('rule_type', sa.String(length=7), nullable=False),
    sa.Column('pattern', sa.Text(), nullable=False),
    sa.Column('status', sa.String(length=14), nullable=False, server_default='ACTIVE'),
    sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.text('CURRENT_TIMESTAMP')),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index('idx_vdis_heuristic_rule_type', 'vdis_heuristic_rule', ['rule_type'], unique=False)
    op.create_index(op.f('ix_vdis_heuristic_rule_id'), 'vdis_heuristic_rule', ['id'], unique=False)

    # 2. Create document table
    op.create_table('vdis_document',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('title', sa.String(length=255), nullable=False),
    sa.Column('file_path', sa.String(length=510), nullable=False),
    sa.Column('file_hash', sa.String(length=64), nullable=False),
    sa.Column('owner_id', sa.Integer(), nullable=False),
    sa.Column('status', sa.String(length=8), nullable=False, server_default='PENDING'),
    sa.Column('expiry_date', sa.DateTime(), nullable=True),
    sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.text('CURRENT_TIMESTAMP')),
    sa.ForeignKeyConstraint(['owner_id'], ['vdis_user.id'], ),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index('idx_vdis_document_hash', 'vdis_document', ['file_hash'], unique=False)
    op.create_index('idx_vdis_document_owner', 'vdis_document', ['owner_id'], unique=False)
    op.create_index(op.f('ix_vdis_document_id'), 'vdis_document', ['id'], unique=False)

    # 3. Create document_approval table
    op.create_table('vdis_document_approval',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('document_id', sa.Integer(), nullable=False),
    sa.Column('approver_id', sa.Integer(), nullable=False),
    sa.Column('status', sa.String(length=8), nullable=False, server_default='PENDING'),
    sa.Column('rejection_reason', sa.String(length=100), nullable=True),
    sa.Column('rejection_text', sa.Text(), nullable=True),
    sa.ForeignKeyConstraint(['document_id'], ['vdis_document.id'], ),
    sa.ForeignKeyConstraint(['approver_id'], ['vdis_user.id'], ),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index('idx_vdis_document_approval_doc', 'vdis_document_approval', ['document_id'], unique=False)
    op.create_index('idx_vdis_document_approval_appr', 'vdis_document_approval', ['approver_id'], unique=False)
    op.create_index(op.f('ix_vdis_document_approval_id'), 'vdis_document_approval', ['id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_vdis_document_approval_id'), table_name='vdis_document_approval')
    op.drop_index('idx_vdis_document_approval_appr', table_name='vdis_document_approval')
    op.drop_index('idx_vdis_document_approval_doc', table_name='vdis_document_approval')
    op.drop_table('vdis_document_approval')
    op.drop_index(op.f('ix_vdis_document_id'), table_name='vdis_document')
    op.drop_index('idx_vdis_document_owner', table_name='vdis_document')
    op.drop_index('idx_vdis_document_hash', table_name='vdis_document')
    op.drop_table('vdis_document')
    op.drop_index(op.f('ix_vdis_heuristic_rule_id'), table_name='vdis_heuristic_rule')
    op.drop_index('idx_vdis_heuristic_rule_type', table_name='vdis_heuristic_rule')
    op.drop_table('vdis_heuristic_rule')
