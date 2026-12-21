import { Button } from '@mui/material';
import type { FunctionComponent } from 'react';
import './styles.scss';
import type { IProps } from './types';

const LargeButton: FunctionComponent<IProps> = ({
	children,
	handleClick,
	onClick,
	variant = 'contained',
	className = '',
	...props
}) => {
	return (
		<Button
			data-cy="large-button"
			{...props}
			className={`largeButton ${className}`}
			variant={variant}
			onClick={handleClick ?? onClick}
		>
			{children}
		</Button>
	);
};

export default LargeButton;
